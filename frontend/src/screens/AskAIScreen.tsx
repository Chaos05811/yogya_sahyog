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
import { loadRecentChats, saveRecentChats, SEED_CONVERSATIONS } from '../services/chatStorage';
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
  const [conversations, setConversations] = useState<Conversation[]>(SEED_CONVERSATIONS);
  const [activeConversationId, setActiveConversationId] = useState<string>('conv-1');
  const [drawerOpen, setDrawerOpen] = useState(false);

  const [inputText, setInputText] = useState('');
  const [selectedImageUri, setSelectedImageUri] = useState<string | null>(null);
  const [isListening, setIsListening] = useState(false);
  const [languageId, setLanguageId] = useState('en');
  const [sourceOpen, setSourceOpen] = useState(false);

  const scrollViewRef = useRef<ScrollView>(null);

  useEffect(() => {
    getLanguageId().then(setLanguageId);
  }, []);

  // Load saved recent chats from AsyncStorage on mount
  useEffect(() => {
    async function initStorage() {
      const loaded = (await loadRecentChats()) ?? [];
      const diagnoseUri = route.params?.intent === 'diagnose' ? route.params.imageUri : undefined;
      const diagnosePrompt = route.params?.prompt;

      if (diagnoseUri) {
        const timeStr = formatChatTime();
        const newId = `conv-${Date.now()}`;
        const newConv: Conversation = {
          id: newId,
          title: 'Field photo plan',
          preview: diagnosePrompt || 'Attached crop image',
          updatedAt: Date.now(),
          messages: [
            {
              id: `greet-${Date.now()}`,
              role: 'assistant',
              text: 'Namaste! 🌿\n\nHow can I help with your farm today?',
              timestamp: timeStr,
            },
            {
              id: `user-${Date.now()}`,
              role: 'user',
              text: diagnosePrompt,
              imageUri: diagnoseUri,
              timestamp: timeStr,
            },
          ],
        };
        const next = [newConv, ...loaded];
        setConversations(next);
        setActiveConversationId(newId);
        saveRecentChats(next);

        setTimeout(() => {
          const assistantMsg: ChatMessage = {
            id: `assistant-${Date.now()}`,
            role: 'assistant',
            text: 'I’ve received the image. A crop plan from this photo will appear here when the AI service is ready.',
            timestamp: formatChatTime(),
            action: {
              label: 'Create crop plan',
              type: 'create-plan',
            },
          };
          updateConversationState(newId, (conv) => ({
            ...conv,
            preview: `${assistantMsg.text?.substring(0, 45)}...`,
            updatedAt: Date.now(),
            messages: [...conv.messages, assistantMsg],
          }));
        }, 700);
        return;
      }

      if (loaded.length > 0) {
        setConversations(loaded);
        setActiveConversationId(loaded[0].id);
      }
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
      saveRecentChats(updatedList);
      return updatedList;
    });
  };

  const handleSend = () => {
    const trimmedText = inputText.trim();
    if (!trimmedText && !selectedImageUri) return;

    if (!activeConversation) return;

    const hasImage = !!selectedImageUri;
    const timeStr = formatChatTime();
    const userMsg: ChatMessage = {
      id: `user-${Date.now()}`,
      role: 'user',
      text: trimmedText || undefined,
      imageUri: selectedImageUri || undefined,
      timestamp: timeStr,
    };

    const targetConvId = activeConversation.id;

    // Update conversation with user message
    updateConversationState(targetConvId, (conv) => {
      const isInitialTitle =
        conv.title === 'New conversation' || conv.title === 'Suitable crop for 2 acres';
      let nextTitle = conv.title;

      if (isInitialTitle && trimmedText) {
        nextTitle =
          trimmedText.length > 36 ? `${trimmedText.substring(0, 36)}...` : trimmedText;
      } else if (isInitialTitle && hasImage) {
        nextTitle = 'Crop Image Analysis';
      }

      return {
        ...conv,
        title: nextTitle,
        preview: trimmedText || 'Attached crop image',
        updatedAt: Date.now(),
        messages: [...conv.messages, userMsg],
      };
    });

    setInputText('');
    setSelectedImageUri(null);
    setIsListening(false);

    setTimeout(() => {
      scrollViewRef.current?.scrollToEnd({ animated: true });
    }, 100);

    // Mock AI response after short delay
    setTimeout(() => {
      const assistantMsg: ChatMessage = {
        id: `assistant-${Date.now()}`,
        role: 'assistant',
        text: hasImage
          ? 'I’ve received the image. Crop-image analysis will be connected when the AI service is ready.'
          : 'I’ve received your question. Personalized agricultural guidance will appear here once the AI service is connected.',
        timestamp: formatChatTime(),
      };

      updateConversationState(targetConvId, (conv) => ({
        ...conv,
        preview: assistantMsg.text?.substring(0, 45) + '...',
        updatedAt: Date.now(),
        messages: [...conv.messages, assistantMsg],
      }));

      setTimeout(() => {
        scrollViewRef.current?.scrollToEnd({ animated: true });
      }, 100);
    }, 600);
  };

  const handleSelectChip = (chipText: string) => {
    setInputText(chipText);
  };

  const handleActionPress = (action: ChatAction) => {
    if (action.type === 'create-plan') {
      Alert.alert(
        'Crop Plan Flow',
        'Crop planning flow will be connected later.',
        [{ text: 'OK' }]
      );
    }
  };

  const handleSelectConversation = (conv: Conversation) => {
    setActiveConversationId(conv.id);
    setDrawerOpen(false);
    setTimeout(() => {
      scrollViewRef.current?.scrollToEnd({ animated: true });
    }, 100);
  };

  const handleNewConversation = () => {
    const newId = `conv-${Date.now()}`;
    const newConv: Conversation = {
      id: newId,
      title: 'New conversation',
      preview: 'Namaste! How can I help with your farm today?',
      updatedAt: Date.now(),
      messages: [
        {
          id: `msg-${Date.now()}`,
          role: 'assistant',
          text: 'Namaste! 🌿\n\nHow can I help with your farm today?',
          timestamp: formatChatTime(),
        },
      ],
    };

    const nextConvs = [newConv, ...conversations];
    setConversations(nextConvs);
    saveRecentChats(nextConvs);
    setActiveConversationId(newId);
    setDrawerOpen(false);
    setInputText('');
    setSelectedImageUri(null);
  };

  const handleDeleteConversation = (convId: string) => {
    const filtered = conversations.filter((c) => c.id !== convId);
    setConversations(filtered);
    saveRecentChats(filtered);

    // If currently active conversation was deleted, pick the top remaining one
    if (activeConversationId === convId) {
      if (filtered.length > 0) {
        setActiveConversationId(filtered[0].id);
      } else {
        // Create clean initial empty conversation if all deleted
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
