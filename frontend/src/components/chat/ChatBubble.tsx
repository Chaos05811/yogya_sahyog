import React, { useState } from 'react';
import { ActivityIndicator, Alert, Image, Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import type { ThemeColors } from '../../theme/colors';
import { useColors, useThemedStyles } from '../../theme/ThemeProvider';
import { fonts } from '../../theme/typography';
import type { ChatAction, ChatMessage } from '../../types/chat';
import { speakText, stopSpeaking } from '../../services/speech';
import { getLanguageId } from '../../services/userStore';
import { TypingDots } from './TypingDots';

type ChatBubbleProps = {
  message: ChatMessage;
  onActionPress?: (action: ChatAction) => void;
  actionDisabled?: boolean;
};

type TextSegment = {
  text: string;
  bold?: boolean;
  italic?: boolean;
};

/** Parse light markdown: **bold**, *italic*, and plain text. */
function parseInlineMarkdown(input: string): TextSegment[] {
  const segments: TextSegment[] = [];
  const pattern = /(\*\*[^*]+\*\*|\*[^*]+\*)/g;
  let lastIndex = 0;
  let match: RegExpExecArray | null;

  while ((match = pattern.exec(input)) !== null) {
    if (match.index > lastIndex) {
      segments.push({ text: input.slice(lastIndex, match.index) });
    }
    const token = match[0];
    if (token.startsWith('**') && token.endsWith('**')) {
      segments.push({ text: token.slice(2, -2), bold: true });
    } else if (token.startsWith('*') && token.endsWith('*')) {
      segments.push({ text: token.slice(1, -1), italic: true });
    } else {
      segments.push({ text: token });
    }
    lastIndex = match.index + token.length;
  }

  if (lastIndex < input.length) {
    segments.push({ text: input.slice(lastIndex) });
  }

  return segments.length > 0 ? segments : [{ text: input }];
}

export function ChatBubble({ message, onActionPress, actionDisabled }: ChatBubbleProps) {
  const colors = useColors();
  const styles = useThemedStyles(makeStyles);
  const [speaking, setSpeaking] = useState(false);
  const isAssistant = message.role === 'assistant';
  const isThinking =
    isAssistant &&
    !(message.text && message.text.trim()) &&
    !message.imageUri &&
    !message.action;
  const isPlanning =
    isAssistant && /^Planning/i.test((message.text || '').trim());
  const canSpeak =
    isAssistant && !isThinking && Boolean(message.text && message.text.trim()) && !isPlanning;

  const handleActionPress = () => {
    if (actionDisabled) {
      return;
    }
    if (onActionPress && message.action) {
      onActionPress(message.action);
    } else {
      Alert.alert(
        'Crop Plan',
        'Crop planning flow will be connected later.',
        [{ text: 'OK' }]
      );
    }
  };

  async function handleSpeak() {
    if (!message.text?.trim()) {
      return;
    }
    if (speaking) {
      await stopSpeaking();
      setSpeaking(false);
      return;
    }
    setSpeaking(true);
    try {
      const languageId = await getLanguageId();
      await speakText(message.text, languageId);
    } catch (error) {
      Alert.alert(error instanceof Error ? error.message : 'Could not speak this reply.');
    } finally {
      setSpeaking(false);
    }
  };

  const renderMessageText = (text: string) => {
    const baseStyle = isAssistant ? styles.assistantText : styles.userText;
    const segments = parseInlineMarkdown(text);

    return (
      <Text style={baseStyle}>
        {segments.map((segment, index) => {
          if (segment.bold) {
            return (
              <Text key={`b-${index}`} style={styles.boldText}>
                {segment.text}
              </Text>
            );
          }
          if (segment.italic) {
            return (
              <Text key={`i-${index}`} style={styles.italicText}>
                {segment.text}
              </Text>
            );
          }
          return <Text key={`t-${index}`}>{segment.text}</Text>;
        })}
      </Text>
    );
  };

  if (isAssistant) {
    return (
      <View style={styles.assistantRow}>
        <View style={[styles.assistantBubble, isThinking && styles.thinkingBubble]}>
          {message.imageUri && (
            <Image
              source={{ uri: message.imageUri }}
              style={styles.bubbleImage}
              resizeMode="cover"
            />
          )}

          {isThinking ? (
            <TypingDots />
          ) : message.text ? (
            renderMessageText(message.text)
          ) : null}

          {isPlanning ? (
            <View style={styles.planningDots}>
              <TypingDots />
            </View>
          ) : null}

          {message.action && (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={message.action.label}
              accessibilityState={{ disabled: Boolean(actionDisabled) }}
              disabled={actionDisabled}
              onPress={handleActionPress}
              style={({ pressed }) => [
                styles.actionCard,
                actionDisabled && styles.actionCardDisabled,
                pressed && !actionDisabled && styles.actionCardPressed,
              ]}
            >
              <View style={styles.actionLeft}>
                <View style={styles.actionIconBadge}>
                  <Ionicons
                    name="clipboard-outline"
                    size={20}
                    color={colors.primary}
                  />
                </View>
                <Text style={styles.actionLabel}>{message.action.label}</Text>
              </View>
              <Ionicons
                name="chevron-forward"
                size={18}
                color={colors.primary}
              />
            </Pressable>
          )}

          {!isThinking ? (
            <View style={styles.assistantFooter}>
              <Text style={styles.assistantTime}>{message.timestamp}</Text>
              {canSpeak ? (
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={speaking ? 'Stop speaking' : 'Speak reply'}
                  onPress={() => {
                    void handleSpeak();
                  }}
                  style={({ pressed }) => [
                    styles.speakBtn,
                    speaking && styles.speakBtnActive,
                    pressed && styles.speakBtnPressed,
                  ]}
                >
                  {speaking ? (
                    <ActivityIndicator size="small" color={colors.primary} />
                  ) : (
                    <Ionicons name="volume-high-outline" size={16} color={colors.primary} />
                  )}
                </Pressable>
              ) : null}
            </View>
          ) : null}
        </View>
      </View>
    );
  }

  return (
    <View style={styles.userRow}>
      <View style={styles.userBubble}>
        {message.imageUri && (
          <Image
            source={{ uri: message.imageUri }}
            style={styles.bubbleImage}
            resizeMode="cover"
            accessibilityLabel="Attached crop image"
          />
        )}

        {message.text ? renderMessageText(message.text) : null}

        <View style={styles.userMeta}>
          <Text style={styles.userTime}>{message.timestamp}</Text>
        </View>
      </View>
    </View>
  );
}

const makeStyles = (colors: ThemeColors) =>
  StyleSheet.create({
  assistantRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginVertical: 8,
    paddingRight: 40,
  },
  assistantBubble: {
    flex: 1,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 20,
    borderTopLeftRadius: 6,
    paddingHorizontal: 16,
    paddingTop: 14,
    paddingBottom: 10,

    shadowColor: colors.text,
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.06,
    shadowRadius: 8,
    elevation: 2,
  },
  thinkingBubble: {
    alignSelf: 'flex-start',
    flex: 0,
    minWidth: 48,
    paddingVertical: 10,
    paddingHorizontal: 14,
  },
  assistantText: {
    fontFamily: fonts.body,
    fontSize: 16,
    lineHeight: 24,
    color: colors.text,
  },
  boldText: {
    fontFamily: fonts.bold,
    color: colors.primary,
  },
  italicText: {
    fontFamily: fonts.body,
    fontStyle: 'italic',
    color: colors.text,
  },
  assistantTime: {
    fontFamily: fonts.body,
    fontSize: 12,
    color: colors.textMuted,
  },
  assistantFooter: {
    marginTop: 8,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  speakBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.paleSage,
  },
  speakBtnActive: {
    backgroundColor: colors.lightGreen,
  },
  speakBtnPressed: {
    opacity: 0.85,
  },
  planningDots: {
    marginTop: 8,
  },

  actionCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: colors.selectedCard,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 14,
    paddingHorizontal: 12,
    paddingVertical: 10,
    marginTop: 12,
  },
  actionCardPressed: {
    backgroundColor: colors.lightGreen,
  },
  actionCardDisabled: {
    opacity: 0.55,
  },
  actionLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  actionIconBadge: {
    width: 32,
    height: 32,
    borderRadius: 8,
    backgroundColor: colors.paleSage,
    alignItems: 'center',
    justifyContent: 'center',
  },
  actionLabel: {
    fontFamily: fonts.semibold,
    fontSize: 15,
    color: colors.primary,
  },

  userRow: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    marginVertical: 8,
    paddingLeft: 40,
  },
  userBubble: {
    backgroundColor: colors.userBubble,
    borderWidth: 1,
    borderColor: colors.userBubbleBorder,
    borderRadius: 20,
    borderTopRightRadius: 6,
    paddingHorizontal: 14,
    paddingTop: 12,
    paddingBottom: 10,
    maxWidth: '88%',

    shadowColor: colors.text,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.04,
    shadowRadius: 4,
    elevation: 1,
  },
  bubbleImage: {
    width: 210,
    height: 150,
    borderRadius: 14,
    marginBottom: 8,
  },
  userText: {
    fontFamily: fonts.body,
    fontSize: 16,
    lineHeight: 23,
    color: colors.text,
  },
  userMeta: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-end',
    marginTop: 6,
  },
  userTime: {
    fontFamily: fonts.body,
    fontSize: 12,
    color: colors.textMuted,
  },
});
