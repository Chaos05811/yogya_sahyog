import React, { useEffect, useRef, useState } from 'react';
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
import { SafeAreaView } from 'react-native-safe-area-context';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { Ionicons } from '@expo/vector-icons';

import { PhotoSourceSheet, type PhotoCaptureCopy } from '../components/PhotoCapture';
import { BackgroundDecoration } from '../components/chat/BackgroundDecoration';
import { ChatBubble } from '../components/chat/ChatBubble';
import { ChatComposer } from '../components/chat/ChatComposer';
import { FarmContextPill } from '../components/chat/FarmContextPill';
import { ListeningStatus } from '../components/chat/ListeningStatus';
import { RecentChatsDrawer } from '../components/chat/RecentChatsDrawer';
import { SelectedImagePreview } from '../components/chat/SelectedImagePreview';
import { SuggestionChips } from '../components/chat/SuggestionChips';
import { getHomeCopy } from '../i18n/home';
import {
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
import { getLanguageId } from '../services/userStore';
import type { ThemeColors } from '../theme/colors';
import { useColors, useThemedStyles } from '../theme/ThemeProvider';
import { fonts } from '../theme/typography';
import type { ChatAction, ChatMessage, Conversation, RootStackParamList } from '../types';

type Props = NativeStackScreenProps<RootStackParamList, 'AskAI'>;

function formatChatTime(): string {
  const now = new Date();
  let hours = now.getHours();
  const minutes = now.getMinutes();
  const ampm = hours >= 12 ? 'PM' : 'AM';
  hours = hours % 12 || 12;
  const minutesStr = minutes < 10 ? `0${minutes}` : `${minutes}`;
  return `${hours}:${minutesStr} ${ampm}`;
}

export function AskAIScreen({ navigation, route }: Props) {
  const colors = useColors();
  const styles = useThemedStyles(makeStyles);
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [activeConversationId, setActiveConversationId] = useState<string>('');
  const [drawerOpen, setDrawerOpen] = useState(false);

  const [inputText, setInputText] = useState('');
  const [selectedImageUri, setSelectedImageUri] = useState<string | null>(null);
  const [pendingS3Key, setPendingS3Key] = useState<string | null>(null);
  const [isListening, setIsListening] = useState(false);
  const [sending, setSending] = useState(false);
  const [languageId, setLanguageId] = useState('en');
  const [sourceOpen, setSourceOpen] = useState(false);
  const sendingLock = useRef(false);

  const scrollViewRef = useRef<ScrollView>(null);

  useEffect(() => {
    getLanguageId().then(setLanguageId);
  }, []);

  useEffect(() => {
    async function initStorage() {
      const diagnoseUri = route.params?.intent === 'diagnose' ? route.params.imageUri : undefined;
      const diagnosePrompt = route.params?.prompt;
      let listed: Conversation[] = [];
      try {
        const server = await fetchConversations();
        listed = server.map((convo) => ({
          id: convo.convoid,
          title: convo.title || 'Conversation',
          preview: convo.title || '',
          updatedAt: Date.parse(convo.updatedat) || Date.now(),
          messages: greetConversation(convo.convoid).messages,
        }));
      } catch {
        listed = [];
      }

      if (diagnoseUri) {
        const draft = greetConversation(`draft-${Date.now()}`);
        draft.title = 'Field photo plan';
        draft.preview = diagnosePrompt || 'Attached crop image';
        setSelectedImageUri(diagnoseUri);
        setPendingS3Key(route.params?.s3Key ?? null);
        if (diagnosePrompt) {
          setInputText(diagnosePrompt);
        }
        setConversations([draft, ...listed]);
        setActiveConversationId(draft.id);
        return;
      }

      listed.sort((a, b) => b.updatedAt - a.updatedAt);
      const startFresh =
        route.params?.intent === 'createPlan' ||
        route.params?.intent === 'diagnose' ||
        Boolean(route.params?.prompt);
      if (!startFresh && listed.length > 0) {
        const latest = listed[0];
        try {
          const detail = await fetchMessages(latest.id);
          listed[0] = toUiConversation(detail.conversation, detail.messages);
        } catch {
          // keep listed preview
        }
        setConversations(listed);
        setActiveConversationId(listed[0].id);
        return;
      }

      const draft = greetConversation(`draft-${Date.now()}`);
      setConversations([draft, ...listed]);
      setActiveConversationId(draft.id);
    }
    initStorage();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (route.params?.intent === 'createPlan') {
      setInputText('Help me create a crop plan for my farm.');
      return;
    }
    if (route.params?.intent === 'chat' && route.params.prompt) {
      setInputText(route.params.prompt);
    }
  }, [route.params?.intent, route.params?.prompt]);

  // Find active conversation
  const activeConversation =
    conversations.find((c) => c.id === activeConversationId) || conversations[0];

  const currentMessages = activeConversation?.messages ?? [];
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
    const trimmedText = inputText.trim();
    if (!trimmedText && !selectedImageUri) return;
    if (!activeConversation) return;
    if (sendingLock.current) return;
    sendingLock.current = true;
    setSending(true);

    const hasImage = !!selectedImageUri;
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
    let s3Key = pendingS3Key;
    const intent = route.params?.intent === 'diagnose' ? 'disease' : route.params?.intent;

    updateConversationState(targetConvId, (conv) => ({
      ...conv,
      preview: trimmedText || 'Attached crop image',
      updatedAt: Date.now(),
      messages: [...conv.messages, userMsg],
    }));

    setInputText('');
    setSelectedImageUri(null);
    setIsListening(false);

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
            if (data.user_message?.s3_key) {
              setPendingS3Key(data.user_message.s3_key);
            }
            setConversations((prev) =>
              prev.map((conv) => {
                if (!conv.messages.some((msg) => msg.id === userMsg.id || msg.id === streamId)) {
                  return conv;
                }
                return {
                  ...conv,
                  id: data.convoid,
                  messages: conv.messages.map((msg) =>
                    msg.id === userMsg.id
                      ? { ...msg, id: data.user_message.message_id }
                      : msg,
                  ),
                };
              }),
            );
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
      setPendingS3Key(result.user_message.s3_key || s3Key);

      const llmMsg: ChatMessage = {
        id: result.llm_message.message_id,
        role: 'assistant',
        text: result.answer,
        timestamp: formatChatTime(),
        action:
          result.metadata?.intent === 'disease' ||
          result.metadata?.intent === 'advisory' ||
          result.metadata?.intent === 'best_crop'
            ? { label: 'Create crop plan', type: 'create-plan' }
            : undefined,
      };

      setConversations((prev) => {
        const next = prev.map((conv) => {
          if (conv.id !== targetConvId && conv.id !== result.convoid) {
            return conv;
          }
          return {
            ...conv,
            id: result.convoid,
            title: result.title || conv.title,
            preview: result.answer.slice(0, 45),
            updatedAt: Date.now(),
            messages: [
              ...conv.messages.filter(
                (m) =>
                  m.id !== userMsg.id &&
                  m.id !== streamId &&
                  m.id !== result.user_message.message_id,
              ),
              {
                ...userMsg,
                id: result.user_message.message_id,
              },
              llmMsg,
            ],
          };
        });
        next.sort((a, b) => b.updatedAt - a.updatedAt);
        return next;
      });
      setActiveConversationId(result.convoid);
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
      Alert.alert(error instanceof Error ? error.message : 'Could not send.');
    } finally {
      sendingLock.current = false;
      setSending(false);
    }
  };

  const handleSelectChip = (chipText: string) => {
    setInputText(chipText);
  };

  const handleActionPress = (action: ChatAction) => {
    if (action.type === 'create-plan') {
      const convoid = activeConversationId;
      if (!convoid || isDraftId(convoid)) {
        Alert.alert('Send a message first, then create a plan.');
        return;
      }
      void createPlanFromChat({
        convoid,
        s3Key: pendingS3Key || undefined,
      })
        .then((plan) => {
          Alert.alert('Crop plan', `Saved ${plan.pid}`);
        })
        .catch((error) => {
          Alert.alert(error instanceof Error ? error.message : 'Could not create plan.');
        });
    }
  };

  const handleSelectConversation = async (conv: Conversation) => {
    setActiveConversationId(conv.id);
    setDrawerOpen(false);
    if (!isDraftId(conv.id) && conv.messages.length <= 1) {
      try {
        const detail = await fetchMessages(conv.id);
        const ui = toUiConversation(detail.conversation, detail.messages);
        setConversations((prev) => prev.map((item) => (item.id === conv.id ? ui : item)));
      } catch {
        // keep listed preview
      }
    }
    setTimeout(() => {
      scrollViewRef.current?.scrollToEnd({ animated: true });
    }, 100);
  };

  const handleNewConversation = () => {
    const draft = greetConversation(`draft-${Date.now()}`);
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
        Alert.alert('Could not delete', 'The conversation was not removed. Try again.');
        return;
      }
    }
    const filtered = conversations.filter((c) => c.id !== convId);
    setConversations(filtered);
    if (activeConversationId === convId) {
      if (filtered.length > 0) {
        setActiveConversationId(filtered[0].id);
      } else {
        handleNewConversation();
      }
    }
  };

  return (
    <SafeAreaView style={styles.safe} edges={['top', 'left', 'right', 'bottom']}>
      {/* Restrained background visual elements */}
      <BackgroundDecoration />

      <KeyboardAvoidingView
        style={styles.keyboardView}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        keyboardVerticalOffset={Platform.OS === 'ios' ? 0 : 20}
      >
        {/* ── 1. Top Header ── */}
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
            <Text style={styles.headerTitle}>Ask Yogya Sahyog</Text>
            <Text style={styles.headerSubtitle}>Your agricultural assistant</Text>
          </View>

          {/* Three-dot menu opens Recent Chats Drawer */}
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

        {/* ── 2. Farm Context Selector Pill ── */}
        <FarmContextPill
          farmName="Greenfield Farm"
          locationName="Ahmedabad"
        />

        {/* ── 3. Chat Messages Scroll Area ── */}
        <ScrollView
          ref={scrollViewRef}
          style={styles.scroll}
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
          onContentSizeChange={() => scrollViewRef.current?.scrollToEnd({ animated: true })}
        >
          {/* Date Separator */}
          <View style={styles.dateBadge}>
            <Text style={styles.dateBadgeText}>Today</Text>
          </View>

          {/* Render Active Conversation Messages */}
          {currentMessages.map((msg) => (
            <ChatBubble
              key={msg.id}
              message={msg}
              onActionPress={handleActionPress}
            />
          ))}
        </ScrollView>

        {/* ── 4. Contextual Suggestion Chips ── */}
        <SuggestionChips onSelectChip={handleSelectChip} />

        {/* ── 5. Selected Image Preview (if image chosen) ── */}
        {selectedImageUri && (
          <SelectedImagePreview
            imageUri={selectedImageUri}
            onRemove={() => setSelectedImageUri(null)}
          />
        )}

        {/* ── 6. Voice Listening Status Strip (when active) ── */}
        {isListening && (
          <ListeningStatus onStopListening={() => setIsListening(false)} />
        )}

        {/* ── 7. Fixed Message Composer ── */}
        <ChatComposer
          text={inputText}
          onChangeText={setInputText}
          onSend={handleSend}
          sending={sending}
          isListening={isListening}
          onToggleListening={() => setIsListening((prev) => !prev)}
          onAttachImage={handleAttachImage}
          hasImage={!!selectedImageUri}
        />
      </KeyboardAvoidingView>

      {/* ── 8. Recent Chats Right Side Drawer ── */}
      <RecentChatsDrawer
        visible={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        conversations={conversations}
        activeConversationId={activeConversationId}
        onSelectConversation={handleSelectConversation}
        onDeleteConversation={handleDeleteConversation}
        onNewConversation={handleNewConversation}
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
  keyboardView: {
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
    borderBottomWidth: 1,
    borderBottomColor: colors.headerLine,
    backgroundColor: colors.background,
  },
  headerIconBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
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
    paddingBottom: 16,
  },
});
