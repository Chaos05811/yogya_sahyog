import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Alert,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { useFocusEffect } from '@react-navigation/native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { Ionicons } from '@expo/vector-icons';

import { PhotoSourceSheet, type PhotoCaptureCopy } from '../components/PhotoCapture';
import { BackgroundDecoration } from '../components/chat/BackgroundDecoration';
import { ChatBubble } from '../components/chat/ChatBubble';
import { ChatComposer } from '../components/chat/ChatComposer';
import { ListeningStatus } from '../components/chat/ListeningStatus';
import { RecentChatsDrawer } from '../components/chat/RecentChatsDrawer';
import { SelectedImagePreview } from '../components/chat/SelectedImagePreview';
import { SuggestionChips } from '../components/chat/SuggestionChips';
import { useKeyboardBottomInset } from '../hooks/useKeyboardBottomInset';
import { getAskAiCopy } from '../i18n/askAi';
import { getHomeCopy } from '../i18n/home';
import {
  createPlanActionFromMetadata,
  createPlanFromChat,
  deleteConversation,
  fetchConversations,
  fetchMessages,
  greetConversation,
  isDraftId,
  streamConversationMessage,
  toUiConversation,
  uploadPhoto,
} from '../services/convo';
import { pickPhoto, type PhotoSource } from '../services/photoPicker';
import {
  cancelVoiceListening,
  startVoiceListening,
  stopVoiceListening,
  translateText,
} from '../services/speech';
import { getLastConversationId, setLastConversationId } from '../services/askAiSession';
import { getLanguageId } from '../services/userStore';
import type { ThemeColors } from '../theme/colors';
import { useColors, useThemedStyles } from '../theme/ThemeProvider';
import { fonts } from '../theme/typography';
import type { ChatAction, ChatMessage, Conversation, RootStackParamList } from '../types';

type Props = NativeStackScreenProps<RootStackParamList, 'AskAI'>;

/** Keep last occurrence of each message id (avoids duplicate React keys after stream finalize). */
function dedupeMessages(messages: ChatMessage[]): ChatMessage[] {
  const seen = new Set<string>();
  const out: ChatMessage[] = [];
  for (let i = messages.length - 1; i >= 0; i -= 1) {
    const msg = messages[i];
    if (!msg?.id || seen.has(msg.id)) {
      continue;
    }
    seen.add(msg.id);
    out.unshift(msg);
  }
  return out;
}

/** Same photo URI only on the first bubble that has it. */
function dedupeImages(messages: ChatMessage[]): ChatMessage[] {
  const seen = new Set<string>();
  return messages.map((msg) => {
    const uri = msg.imageUri;
    if (!uri) {
      return msg;
    }
    if (seen.has(uri)) {
      return { ...msg, imageUri: undefined };
    }
    seen.add(uri);
    return msg;
  });
}

function formatChatTime(): string {
  const now = new Date();
  let hours = now.getHours();
  const minutes = now.getMinutes();
  const seconds = now.getSeconds();
  const ampm = hours >= 12 ? 'PM' : 'AM';
  hours = hours % 12 || 12;
  const pad = (n: number) => (n < 10 ? `0${n}` : `${n}`);
  return `${hours}:${pad(minutes)}:${pad(seconds)} ${ampm}`;
}

const DEFAULT_IMAGE_QUESTION =
  'Tell me the health and other information of this plant';

export function AskAIScreen({ navigation, route }: Props) {
  const colors = useColors();
  const styles = useThemedStyles(makeStyles);
  const insets = useSafeAreaInsets();
  const {
    inset: keyboardInset,
    measureRef: keyboardMeasureRef,
    onProbeLayout,
  } = useKeyboardBottomInset();
  const keyboardOpen = keyboardInset > 0;
  // Keyboard covers the home indicator — only a small gap above the keys.
  const composerBottomPad = keyboardOpen ? 8 : Math.max(insets.bottom, 10);

  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [activeConversationId, setActiveConversationId] = useState<string>('');
  const [drawerOpen, setDrawerOpen] = useState(false);

  const [inputText, setInputText] = useState('');
  const [selectedImageUri, setSelectedImageUri] = useState<string | null>(null);
  const [pendingS3Key, setPendingS3Key] = useState<string | null>(null);
  const [isListening, setIsListening] = useState(false);
  const [sending, setSending] = useState(false);
  const [creatingPlan, setCreatingPlan] = useState(false);
  const [languageId, setLanguageId] = useState('en');
  const [sourceOpen, setSourceOpen] = useState(false);
  const sendingLock = useRef(false);
  const creatingPlanLock = useRef(false);
  const languageIdRef = useRef(languageId);
  languageIdRef.current = languageId;
  const hydrateToken = useRef(0);

  const applyHydrated = useCallback(async (convoid: string) => {
    const token = ++hydrateToken.current;
    const detail = await fetchMessages(convoid);
    if (token !== hydrateToken.current) {
      return;
    }
    const ui = toUiConversation(
      detail.conversation,
      detail.messages,
      undefined,
      languageIdRef.current,
    );
    setConversations((prev) => prev.map((item) => (item.id === convoid ? ui : item)));
  }, []);

  const scrollViewRef = useRef<ScrollView>(null);
  const askCopy = getAskAiCopy(languageId);

  useEffect(() => {
    if (!keyboardOpen) {
      return;
    }
    const id = requestAnimationFrame(() => {
      scrollViewRef.current?.scrollToEnd({ animated: true });
    });
    return () => cancelAnimationFrame(id);
  }, [keyboardOpen]);

  useFocusEffect(
    useCallback(() => {
      let alive = true;
      getLanguageId().then((id) => {
        if (alive) {
          setLanguageId(id);
        }
      });
      return () => {
        alive = false;
      };
    }, []),
  );

  useFocusEffect(
    useCallback(() => {
      const id = activeConversationId;
      if (!id || isDraftId(id)) {
        return;
      }
      void applyHydrated(id).catch(() => {
        // Keep whatever is already on screen; select/init show an alert.
      });
    }, [activeConversationId, applyHydrated]),
  );

  useEffect(() => {
    async function initStorage() {
      const diagnoseUri = route.params?.intent === 'diagnose' ? route.params.imageUri : undefined;
      const diagnosePrompt = route.params?.prompt;
      let listed: Conversation[] = [];
      try {
        const server = await fetchConversations();
        listed = server.map((convo) => ({
          id: convo.convoid,
          title: convo.title || getAskAiCopy(languageIdRef.current).conversationFallback,
          preview: convo.title || '',
          updatedAt: Date.parse(convo.updatedat) || Date.now(),
          messages: [],
        }));
      } catch {
        listed = [];
      }

      // Newest conversation first.
      listed.sort((a, b) => b.updatedAt - a.updatedAt);

      if (diagnoseUri) {
        const draft = greetConversation(`draft-${Date.now()}`, languageIdRef.current);
        draft.title = getAskAiCopy(languageIdRef.current).fieldPhotoPlan;
        draft.preview = diagnosePrompt || getAskAiCopy(languageIdRef.current).attachedImage;
        setSelectedImageUri(diagnoseUri);
        setPendingS3Key(route.params?.s3Key ?? null);
        if (diagnosePrompt) {
          setInputText(diagnosePrompt);
        }
        setConversations([draft, ...listed]);
        setActiveConversationId(draft.id);
        return;
      }

      const startFresh =
        route.params?.intent === 'createPlan' ||
        route.params?.intent === 'diagnose' ||
        Boolean(route.params?.prompt);
      if (!startFresh && listed.length > 0) {
        const savedId = await getLastConversationId();
        const resumeId =
          (savedId && listed.some((c) => c.id === savedId) ? savedId : null) || listed[0].id;
        const resumeIndex = listed.findIndex((c) => c.id === resumeId);
        const index = resumeIndex >= 0 ? resumeIndex : 0;
        if (index > 0) {
          const [active] = listed.splice(index, 1);
          listed.unshift(active);
        }
        setConversations(listed);
        setActiveConversationId(listed[0].id);
        void setLastConversationId(listed[0].id);
        try {
          await applyHydrated(listed[0].id);
        } catch {
          Alert.alert(getAskAiCopy(languageIdRef.current).loadFailed);
        }
        return;
      }

      const draft = greetConversation(`draft-${Date.now()}`, languageIdRef.current);
      setConversations([draft, ...listed]);
      setActiveConversationId(draft.id);
    }
    initStorage();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (route.params?.intent === 'createPlan') {
      setInputText(getAskAiCopy(languageId).createPlanPrompt);
      return;
    }
    if (route.params?.intent === 'chat' && route.params.prompt) {
      setInputText(route.params.prompt);
    }
  }, [route.params?.intent, route.params?.prompt, languageId]);

  // Keep draft greetings / empty-chat titles in the active language.
  useEffect(() => {
    const copy = getAskAiCopy(languageId);
    setConversations((prev) =>
      prev.map((conv) => {
        const onlyGreeting =
          conv.messages.length === 1 && conv.messages[0]?.id.startsWith('greet-');
        if (!onlyGreeting && !isDraftId(conv.id)) {
          return conv;
        }
        if (!onlyGreeting) {
          return conv;
        }
        return {
          ...conv,
          title: isDraftId(conv.id) ? copy.greetingTitle : conv.title,
          preview: copy.greetingPreview,
          messages: [
            {
              ...conv.messages[0],
              text: copy.greetingText,
            },
          ],
        };
      }),
    );
  }, [languageId]);

  // Find active conversation
  const activeConversation =
    conversations.find((c) => c.id === activeConversationId) || conversations[0];

  const currentMessages = dedupeImages(dedupeMessages(activeConversation?.messages ?? []));
  const hasUserMessage = currentMessages.some((msg) => msg.role === 'user');
  const showSuggestions = !hasUserMessage;

  // Land on the latest messages of the active chat.
  useEffect(() => {
    if (!currentMessages.length) {
      return;
    }
    const timer = setTimeout(() => {
      scrollViewRef.current?.scrollToEnd({ animated: false });
    }, 50);
    return () => clearTimeout(timer);
  }, [activeConversationId, currentMessages.length]);

  const homeCopy = getHomeCopy(languageId);
  const photoCopy: PhotoCaptureCopy = {
    camera: homeCopy.camera,
    gallery: homeCopy.gallery,
    cancel: homeCopy.cancel,
    photoSourceTitle: homeCopy.photoSourceTitle,
    photoSourceLede: homeCopy.photoSourceLede,
    retake: homeCopy.retake,
    ok: homeCopy.ok,
    back: homeCopy.back,
  };

  const capturePhoto = (source: PhotoSource) => {
    setSourceOpen(false);
    setTimeout(async () => {
      const result = await pickPhoto(source);
      if (result.ok) {
        setSelectedImageUri(result.uri);
        try {
          const key = await uploadPhoto(
            result.uri,
            isDraftId(activeConversationId) ? undefined : activeConversationId,
          );
          setPendingS3Key(key);
        } catch {
          setPendingS3Key(null);
        }
        return;
      }
      if (result.reason === 'denied') {
        Alert.alert(
          source === 'camera' ? homeCopy.cameraDeniedTitle : homeCopy.galleryDeniedTitle,
          source === 'camera' ? homeCopy.cameraDeniedBody : homeCopy.galleryDeniedBody,
        );
        return;
      }
      if (result.reason === 'failed') {
        Alert.alert(homeCopy.cameraError);
      }
    }, 280);
  };

  const handleAttachImage = () => {
    setSourceOpen(true);
  };

  const updateConversationState = (
    convId: string,
    updater: (conv: Conversation) => Conversation
  ) => {
    setConversations((prevConvs) => {
      const updatedList = prevConvs.map((c) => (c.id === convId ? updater(c) : c));
      // Sort newest first
      updatedList.sort((a, b) => b.updatedAt - a.updatedAt);
      return updatedList;
    });
  };

  const handleSend = async () => {
    const typedText = inputText.trim();
    const hasImage = !!selectedImageUri;
    if (!typedText && !hasImage) return;
    if (!activeConversation) return;
    if (sendingLock.current) return;
    sendingLock.current = true;
    setSending(true);

    // Image-only: still send a clear plant-health question to backend/brain.
    const trimmedText = typedText || (hasImage ? DEFAULT_IMAGE_QUESTION : '');
    const timeStr = formatChatTime();
    const userMsg: ChatMessage = {
      id: `user-${Date.now()}`,
      role: 'user',
      text: trimmedText || undefined,
      imageUri: selectedImageUri || undefined,
      timestamp: timeStr,
    };

    let targetConvId = activeConversation.id;
    const imageUri = selectedImageUri;
    let s3Key = hasImage ? pendingS3Key : null;
    const intent =
      route.params?.intent === 'diagnose'
        ? 'disease'
        : !typedText && hasImage
          ? 'disease'
          : route.params?.intent;

    updateConversationState(targetConvId, (conv) => ({
      ...conv,
      preview: trimmedText || askCopy.attachedImage,
      updatedAt: Date.now(),
      messages: [...conv.messages, userMsg],
    }));

    setInputText('');
    setSelectedImageUri(null);
    if (isListening) {
      setIsListening(false);
      void cancelVoiceListening();
    }

    try {
      if (hasImage && !s3Key && imageUri) {
        s3Key = await uploadPhoto(
          imageUri,
          isDraftId(targetConvId) ? undefined : targetConvId,
        );
      }
      const streamId = `llm-stream-${Date.now()}`;
      const streamMsg: ChatMessage = {
        id: streamId,
        role: 'assistant',
        text: '',
        timestamp: formatChatTime(),
      };
      updateConversationState(targetConvId, (conv) => ({
        ...conv,
        messages: [...conv.messages, streamMsg],
      }));

      const result = await streamConversationMessage(
        {
          convoid: isDraftId(targetConvId) ? undefined : targetConvId,
          question: trimmedText,
          s3Key: s3Key || undefined,
          intent,
        },
        {
          onStart: (data) => {
            if (hasImage && data.user_message?.s3_key) {
              setPendingS3Key(data.user_message.s3_key);
            }
            setConversations((prev) => {
              const renamed = prev.map((conv) => {
                if (!conv.messages.some((msg) => msg.id === userMsg.id || msg.id === streamId)) {
                  return conv;
                }
                return {
                  ...conv,
                  id: data.convoid,
                  messages: dedupeMessages(
                    conv.messages.map((msg) =>
                      msg.id === userMsg.id
                        ? { ...msg, id: data.user_message.message_id }
                        : msg,
                    ),
                  ),
                };
              });
              // Collapse draft + existing list entry if both now share convoid.
              const seen = new Set<string>();
              return renamed.filter((conv) => {
                if (seen.has(conv.id)) {
                  return false;
                }
                seen.add(conv.id);
                return true;
              });
            });
            targetConvId = data.convoid;
            setActiveConversationId(data.convoid);
          },
          onToken: (text) => {
            setConversations((prev) =>
              prev.map((conv) => {
                if (!conv.messages.some((msg) => msg.id === streamId)) {
                  return conv;
                }
                return {
                  ...conv,
                  messages: conv.messages.map((msg) => {
                    if (msg.id !== streamId) {
                      return msg;
                    }
                    return { ...msg, text: `${msg.text || ''}${text}` };
                  }),
                };
              }),
            );
          },
        },
      );
      setPendingS3Key(hasImage ? result.user_message.s3_key || s3Key : null);

      const rawAnswer = (() => {
        const raw = (result.answer || '').trim();
        if (
          !raw ||
          raw.startsWith('{') ||
          raw.startsWith('[') ||
          raw.includes('"fusion_id"') ||
          raw.includes('"models_called"') ||
          /2\)\s*All context-required/i.test(raw) ||
          /context-required facts/i.test(raw)
        ) {
          return (
            askCopy.plainWordsRetry
          );
        }
        return result.answer || '';
      })();

      let displayAnswer = rawAnswer;
      let action = createPlanActionFromMetadata(result.metadata);
      try {
        if (languageId !== 'en') {
          displayAnswer = await translateText(rawAnswer, languageId, 'en');
          if (action?.label) {
            const label = await translateText(action.label, languageId, 'en');
            action = { ...action, label };
          }
        }
      } catch {
        displayAnswer = rawAnswer;
      }

      const llmMsg: ChatMessage = {
        id: result.llm_message.message_id,
        role: 'assistant',
        text: displayAnswer,
        timestamp: formatChatTime(),
        action,
      };

      setConversations((prev) => {
        const userId = result.user_message.message_id;
        const llmId = result.llm_message.message_id;
        const matched = prev.filter(
          (conv) => conv.id === targetConvId || conv.id === result.convoid,
        );
        const base = matched[0] || prev.find((c) => c.id === targetConvId) || prev[0];
        const others = prev.filter(
          (conv) => conv.id !== targetConvId && conv.id !== result.convoid,
        );
        const cleaned = (base?.messages || []).filter(
          (m) =>
            m.id !== userMsg.id &&
            m.id !== streamId &&
            m.id !== userId &&
            m.id !== llmId,
        );
        const finalized: Conversation = {
          ...(base || {
            id: result.convoid,
            title: result.title || 'Conversation',
            preview: '',
            updatedAt: Date.now(),
            messages: [],
          }),
          id: result.convoid,
          title: result.title || base?.title || 'Conversation',
          preview: displayAnswer.slice(0, 45),
          updatedAt: Date.now(),
          messages: dedupeMessages([
            ...cleaned,
            {
              ...userMsg,
              id: userId,
            },
            llmMsg,
          ]),
        };
        const next = [finalized, ...others];
        next.sort((a, b) => b.updatedAt - a.updatedAt);
        return next;
      });
      setActiveConversationId(result.convoid);
      void setLastConversationId(result.convoid);
    } catch (error) {
      const persistedId =
        error && typeof error === 'object' && 'convoid' in error
          ? (error as { convoid?: string }).convoid
          : undefined;
      const movedKey =
        error && typeof error === 'object' && 's3_key' in error
          ? (error as { s3_key?: string }).s3_key
          : undefined;
      if (persistedId) {
        setConversations((prev) =>
          prev.map((conv) => (conv.id === targetConvId ? { ...conv, id: persistedId } : conv)),
        );
        setActiveConversationId(persistedId);
      }
      if (movedKey) {
        setPendingS3Key(movedKey);
      }
      setConversations((prev) =>
        prev.map((conv) => ({
          ...conv,
          messages: conv.messages.filter((msg) => !msg.id.startsWith('llm-stream-') || Boolean(msg.text)),
        })),
      );
      Alert.alert(error instanceof Error ? error.message : askCopy.sendFailed);
    } finally {
      sendingLock.current = false;
      setSending(false);
    }
  };

  const handleSelectChip = (chipText: string) => {
    setInputText(chipText);
  };

  async function handleToggleListening() {
    if (isListening) {
      setIsListening(false);
      try {
        const transcript = await stopVoiceListening(languageId);
        if (transcript) {
          setInputText((prev) => (prev.trim() ? `${prev.trim()} ${transcript}` : transcript));
        }
      } catch (error) {
        Alert.alert(error instanceof Error ? error.message : askCopy.micUnderstandFailed);
      }
      return;
    }
    try {
      await startVoiceListening();
      setIsListening(true);
    } catch (error) {
      setIsListening(false);
      Alert.alert(error instanceof Error ? error.message : askCopy.micStartFailed);
    }
  }

  async function handleStopListening() {
    if (!isListening) {
      return;
    }
    setIsListening(false);
    try {
      const transcript = await stopVoiceListening(languageId);
      if (transcript) {
        setInputText((prev) => (prev.trim() ? `${prev.trim()} ${transcript}` : transcript));
      }
    } catch (error) {
      Alert.alert(error instanceof Error ? error.message : askCopy.micUnderstandFailed);
    }
  }

  const handleActionPress = (action: ChatAction) => {
    if (action.type === 'create-plan') {
      const convoid = activeConversationId;
      if (!convoid || isDraftId(convoid)) {
        Alert.alert(askCopy.planNeedMessage);
        return;
      }
      if (creatingPlanLock.current || creatingPlan) {
        return;
      }
      creatingPlanLock.current = true;
      setCreatingPlan(true);

      const planningId = `plan-pending-${Date.now()}`;
      const planningMsg: ChatMessage = {
        id: planningId,
        role: 'assistant',
        text: askCopy.planning,
        timestamp: formatChatTime(),
      };
      setConversations((prev) =>
        prev.map((conv) =>
          conv.id === convoid
            ? { ...conv, messages: [...conv.messages, planningMsg], updatedAt: Date.now() }
            : conv,
        ),
      );

      void createPlanFromChat({
        convoid,
        s3Key: pendingS3Key || undefined,
      })
        .then((plan) => {
          navigation.navigate('Main', {
            screen: 'HomeTab',
            params: {
              screen: 'PlanDetail',
              params: { planId: plan.pid },
            },
          });
        })
        .catch((error) => {
          setConversations((prev) =>
            prev.map((conv) =>
              conv.id === convoid
                ? {
                    ...conv,
                    messages: conv.messages.filter((msg) => msg.id !== planningId),
                  }
                : conv,
            ),
          );
          Alert.alert(error instanceof Error ? error.message : askCopy.planFailed);
        })
        .finally(() => {
          creatingPlanLock.current = false;
          setCreatingPlan(false);
        });
    }
  };

  const handleSelectConversation = async (conv: Conversation) => {
    setActiveConversationId(conv.id);
    void setLastConversationId(conv.id);
    setDrawerOpen(false);
    if (!isDraftId(conv.id)) {
      try {
        await applyHydrated(conv.id);
      } catch {
        Alert.alert(askCopy.loadFailed);
      }
    }
    setTimeout(() => {
      scrollViewRef.current?.scrollToEnd({ animated: true });
    }, 100);
  };

  const handleNewConversation = () => {
    const draft = greetConversation(`draft-${Date.now()}`, languageId);
    setConversations((prev) => [draft, ...prev.filter((c) => !isDraftId(c.id) || c.id === draft.id)]);
    setActiveConversationId(draft.id);
    setDrawerOpen(false);
    setInputText('');
    setSelectedImageUri(null);
    setPendingS3Key(null);
  };

  const handleDeleteConversation = async (convId: string) => {
    if (!isDraftId(convId)) {
      try {
        await deleteConversation(convId);
      } catch {
        Alert.alert(askCopy.deleteFailedTitle, askCopy.deleteFailedBody);
        return;
      }
    }
    const filtered = conversations.filter((c) => c.id !== convId);
    setConversations(filtered);
    if (activeConversationId === convId) {
      if (filtered.length > 0) {
        const nextId = filtered[0].id;
        setActiveConversationId(nextId);
        void setLastConversationId(nextId);
        if (!isDraftId(nextId)) {
          void applyHydrated(nextId).catch(() => {
            Alert.alert(askCopy.loadFailed);
          });
        }
      } else {
        handleNewConversation();
      }
    }
  };

  return (
    <SafeAreaView style={styles.safe} edges={['top', 'left', 'right']}>
      {/* Full-bleed probe — measures real window vs keyboard (no visual effect) */}
      <View
        ref={keyboardMeasureRef}
        collapsable={false}
        pointerEvents="none"
        style={styles.keyboardProbe}
        onLayout={onProbeLayout}
      />

      <BackgroundDecoration />

      <KeyboardAvoidingView
        style={styles.body}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        enabled={Platform.OS === 'ios'}
      >
        {/* Lift covered px on Android (and iOS when probe reports coverage) */}
        <View style={[styles.body, { paddingBottom: keyboardInset }]}>
          <View style={styles.header}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Go back"
              accessibilityHint="Navigates back to the previous screen"
              onPress={() => navigation.goBack()}
              style={({ pressed }) => [styles.headerIconBtn, pressed && styles.pressedIcon]}
            >
              <Ionicons name="arrow-back" size={24} color={colors.primary} />
            </Pressable>

            <View style={styles.headerTitleGroup}>
              <Text style={styles.headerTitle}>{askCopy.title}</Text>
              <Text style={styles.headerSubtitle}>{askCopy.subtitle}</Text>
            </View>

            <View style={styles.headerActions}>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Start new conversation"
                accessibilityHint="Creates a fresh chat"
                onPress={handleNewConversation}
                style={({ pressed }) => [styles.headerIconBtn, pressed && styles.pressedIcon]}
              >
                <Ionicons name="add" size={26} color={colors.primary} />
              </Pressable>

              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Open recent chats"
                accessibilityHint="Opens the recent conversations drawer"
                onPress={() => setDrawerOpen(true)}
                style={({ pressed }) => [styles.headerIconBtn, pressed && styles.pressedIcon]}
              >
                <Ionicons name="ellipsis-vertical" size={22} color={colors.primary} />
              </Pressable>
            </View>
          </View>

          <ScrollView
            ref={scrollViewRef}
            style={styles.scroll}
            contentContainerStyle={styles.scrollContent}
            showsVerticalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
            keyboardDismissMode={Platform.OS === 'ios' ? 'interactive' : 'on-drag'}
            onContentSizeChange={() => scrollViewRef.current?.scrollToEnd({ animated: true })}
          >
            <View style={styles.dateBadge}>
              <Text style={styles.dateBadgeText}>{askCopy.today}</Text>
            </View>

            {currentMessages.map((msg) => (
              <ChatBubble
                key={msg.id}
                message={msg}
                onActionPress={handleActionPress}
                actionDisabled={creatingPlan}
              />
            ))}
          </ScrollView>

          <View style={[styles.composerBar, { paddingBottom: composerBottomPad }]}>
            {showSuggestions ? <SuggestionChips onSelectChip={handleSelectChip} languageId={languageId} /> : null}

            {selectedImageUri ? (
              <SelectedImagePreview
                imageUri={selectedImageUri}
                onRemove={() => setSelectedImageUri(null)}
                languageId={languageId}
              />
            ) : null}

            {isListening ? (
              <ListeningStatus
                languageId={languageId}
                onStopListening={() => {
                  void handleStopListening();
                }}
              />
            ) : null}

            <ChatComposer
              text={inputText}
              onChangeText={setInputText}
              onSend={handleSend}
              sending={sending}
              isListening={isListening}
              onToggleListening={() => {
                void handleToggleListening();
              }}
              onAttachImage={handleAttachImage}
              hasImage={!!selectedImageUri}
              languageId={languageId}
            />
          </View>
        </View>
      </KeyboardAvoidingView>

      <RecentChatsDrawer
        visible={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        conversations={conversations}
        activeConversationId={activeConversationId}
        onSelectConversation={handleSelectConversation}
        onDeleteConversation={handleDeleteConversation}
        onNewConversation={handleNewConversation}
        languageId={languageId}
      />

      <PhotoSourceSheet
        visible={sourceOpen}
        copy={photoCopy}
        onClose={() => setSourceOpen(false)}
        onPick={capturePhoto}
      />
    </SafeAreaView>
  );
}


const makeStyles = (colors: ThemeColors) =>
  StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: colors.background,
  },
  keyboardProbe: {
    ...StyleSheet.absoluteFillObject,
    zIndex: -1,
  },
  body: {
    flex: 1,
  },

  // ── Header ──
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 12,
    paddingTop: 6,
    paddingBottom: 6,
    backgroundColor: colors.background,
  },
  headerIconBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerActions: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  pressedIcon: {
    backgroundColor: colors.paleSage,
  },
  headerTitleGroup: {
    flex: 1,
    marginLeft: 8,
    justifyContent: 'center',
  },
  headerTitle: {
    fontFamily: fonts.bold,
    fontSize: 18,
    color: colors.primary,
    lineHeight: 22,
  },
  headerSubtitle: {
    fontFamily: fonts.body,
    fontSize: 12,
    color: colors.textMuted,
  },

  // ── Date Separator Badge ──
  dateBadge: {
    alignSelf: 'center',
    backgroundColor: colors.paleSage,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 4,
    marginVertical: 10,
  },
  dateBadgeText: {
    fontFamily: fonts.medium,
    fontSize: 12,
    color: colors.textMuted,
  },

  // ── Scroll Content ──
  scroll: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: 16,
    paddingTop: 4,
    paddingBottom: 12,
    flexGrow: 1,
  },

  composerBar: {
    backgroundColor: 'transparent',
  },
});
