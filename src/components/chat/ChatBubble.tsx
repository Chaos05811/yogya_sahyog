import React from 'react';
import { Alert, Image, Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors } from '../../theme/colors';
import { fonts } from '../../theme/typography';
import type { ChatAction, ChatMessage } from '../../types/chat';
import { AssistantIcon } from './AssistantIcon';

type ChatBubbleProps = {
  message: ChatMessage;
  onActionPress?: (action: ChatAction) => void;
};

export function ChatBubble({ message, onActionPress }: ChatBubbleProps) {
  const isAssistant = message.role === 'assistant';

  const handleActionPress = () => {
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

  /**
   * Render rich text with deep forest green highlights for key agricultural terms.
   */
  const renderMessageText = (text: string) => {
    const highlightPhrase = 'soil, season, weather and budget';

    if (text.includes(highlightPhrase)) {
      const parts = text.split(highlightPhrase);
      return (
        <Text style={isAssistant ? styles.assistantText : styles.userText}>
          {parts[0]}
          <Text style={styles.highlightedText}>{highlightPhrase}</Text>
          {parts[1]}
        </Text>
      );
    }

    return (
      <Text style={isAssistant ? styles.assistantText : styles.userText}>
        {text}
      </Text>
    );
  };

  if (isAssistant) {
    return (
      <View style={styles.assistantRow}>
        <View style={styles.avatarContainer}>
          <AssistantIcon size={36} />
        </View>

        <View style={styles.assistantBubbleWrapper}>
          <View style={styles.assistantBubble}>
            {message.imageUri && (
              <Image
                source={{ uri: message.imageUri }}
                style={styles.bubbleImage}
                resizeMode="cover"
              />
            )}

            {message.text ? renderMessageText(message.text) : null}

            {/* Embedded Action Card if message has an action */}
            {message.action && (
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={message.action.label}
                onPress={handleActionPress}
                style={({ pressed }) => [
                  styles.actionCard,
                  pressed && styles.actionCardPressed,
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

            <Text style={styles.assistantTime}>{message.timestamp}</Text>
          </View>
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

        {message.text ? (
          <Text style={styles.userText}>{message.text}</Text>
        ) : null}

        <View style={styles.userMeta}>
          <Text style={styles.userTime}>{message.timestamp}</Text>
          <Ionicons name="checkmark-done" size={16} color={colors.primary} />
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  // Assistant layout
  assistantRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginVertical: 8,
    paddingRight: 40,
  },
  avatarContainer: {
    marginRight: 8,
    marginTop: 2,
  },
  assistantBubbleWrapper: {
    flex: 1,
  },
  assistantBubble: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: '#E2ECE0',
    borderRadius: 20,
    borderTopLeftRadius: 6,
    paddingHorizontal: 16,
    paddingTop: 14,
    paddingBottom: 10,

    // Soft green shadow glow
    shadowColor: '#103A32',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.06,
    shadowRadius: 8,
    elevation: 2,
  },
  assistantText: {
    fontFamily: fonts.body,
    fontSize: 16,
    lineHeight: 24,
    color: colors.text,
  },
  highlightedText: {
    fontFamily: fonts.bold,
    color: colors.primary,
  },
  assistantTime: {
    fontFamily: fonts.body,
    fontSize: 12,
    color: colors.textMuted,
    marginTop: 8,
  },

  // Action Card inside Assistant Bubble
  actionCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#F0F7EC',
    borderWidth: 1,
    borderColor: '#D4E4CE',
    borderRadius: 14,
    paddingHorizontal: 12,
    paddingVertical: 10,
    marginTop: 12,
  },
  actionCardPressed: {
    backgroundColor: '#E4F0DE',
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
    backgroundColor: '#E2EFE0',
    alignItems: 'center',
    justifyContent: 'center',
  },
  actionLabel: {
    fontFamily: fonts.semibold,
    fontSize: 15,
    color: colors.primary,
  },

  // User layout
  userRow: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    marginVertical: 8,
    paddingLeft: 40,
  },
  userBubble: {
    backgroundColor: '#DCEBDB',
    borderWidth: 1,
    borderColor: '#CCE0CB',
    borderRadius: 20,
    borderTopRightRadius: 6,
    paddingHorizontal: 14,
    paddingTop: 12,
    paddingBottom: 10,
    maxWidth: '88%',

    // Soft shadow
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
    gap: 4,
    marginTop: 6,
  },
  userTime: {
    fontFamily: fonts.body,
    fontSize: 12,
    color: '#4B634E',
  },
});
