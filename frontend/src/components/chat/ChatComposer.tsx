import React from 'react';
import { Pressable, StyleSheet, TextInput, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import type { ThemeColors } from '../../theme/colors';
import { useColors, useThemedStyles } from '../../theme/ThemeProvider';
import { fonts } from '../../theme/typography';
import { VoiceBlobButton } from './VoiceBlobButton';
import { getAskAiCopy } from '../../i18n/askAi';

type ChatComposerProps = {
  text: string;
  onChangeText: (text: string) => void;
  onSend: () => void;
  isListening: boolean;
  onToggleListening: () => void;
  onAttachImage: () => void;
  hasImage?: boolean;
  sending?: boolean;
  languageId?: string;
};

export function ChatComposer({
  text,
  onChangeText,
  onSend,
  isListening,
  onToggleListening,
  onAttachImage,
  hasImage = false,
  sending = false,
  languageId = 'en',
}: ChatComposerProps) {
  const colors = useColors();
  const styles = useThemedStyles(makeStyles);
  const copy = getAskAiCopy(languageId);
  const canSend = !sending && (text.trim().length > 0 || hasImage);

  return (
    <View style={styles.outerContainer}>
      <View style={styles.composerCard}>
        {/* 1. Image Upload (+) Button */}
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Attach crop image"
          accessibilityHint="Opens photo library to select a crop image"
          onPress={onAttachImage}
          style={({ pressed }) => [
            styles.attachBtn,
            pressed && styles.attachBtnPressed,
          ]}
        >
          <Ionicons name="add" size={22} color={colors.primary} />
        </Pressable>

        {/* 2. Multiline Text Input */}
        <TextInput
          value={text}
          onChangeText={onChangeText}
          placeholder={copy.placeholder}
          placeholderTextColor={colors.textMuted}
          style={styles.input}
          multiline
          maxLength={1000}
          accessibilityLabel="Message input"
          accessibilityHint="Type your agricultural question here"
        />

        {/* Right Action Controls: [ Mic ] [ Send ] */}
        <View style={styles.controlsRow}>
          {/* 3. Animated Voice Mic Button */}
          <VoiceBlobButton
            isListening={isListening}
            onToggleListening={onToggleListening}
          />

          {/* 4. Send Button */}
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Send message"
            accessibilityHint="Sends your message to Yogya Sahyog assistant"
            disabled={!canSend}
            onPress={onSend}
            style={({ pressed }) => [
              styles.sendButton,
              !canSend && styles.sendButtonDisabled,
              pressed && canSend && styles.sendButtonPressed,
            ]}
          >
            <Ionicons
              name="send"
              size={16}
              color={colors.onPrimary}
              style={styles.sendIcon}
            />
          </Pressable>
        </View>
      </View>
    </View>
  );
}

const makeStyles = (colors: ThemeColors) =>
  StyleSheet.create({
  outerContainer: {
    paddingHorizontal: 12,
    paddingBottom: 0,
    paddingTop: 4,
    backgroundColor: 'transparent',
  },
  composerCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 24,
    paddingHorizontal: 4,
    paddingVertical: 4,

    shadowColor: colors.text,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.12,
    shadowRadius: 10,
    elevation: 6,
  },
  attachBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: colors.paleSage,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 4,
  },
  attachBtnPressed: {
    backgroundColor: colors.lightGreen,
  },
  input: {
    flex: 1,
    fontFamily: fonts.body,
    fontSize: 14,
    color: colors.text,
    maxHeight: 88,
    minHeight: 36,
    paddingVertical: 6,
    paddingHorizontal: 4,
  },
  controlsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginLeft: 4,
  },
  sendButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',

    // Shadow for send button
    shadowColor: colors.primary,
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.18,
    shadowRadius: 3,
    elevation: 2,
  },
  sendButtonDisabled: {
    backgroundColor: colors.mutedSage,
    shadowOpacity: 0,
    elevation: 0,
  },
  sendButtonPressed: {
    backgroundColor: colors.primaryDark,
  },
  sendIcon: {
    marginLeft: 1,
  },
});
