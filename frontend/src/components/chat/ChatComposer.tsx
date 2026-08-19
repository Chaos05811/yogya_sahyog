import React from 'react';
import { Pressable, StyleSheet, TextInput, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import type { ThemeColors } from '../../theme/colors';
import { useColors, useThemedStyles } from '../../theme/ThemeProvider';
import { fonts } from '../../theme/typography';
import { VoiceBlobButton } from './VoiceBlobButton';

type ChatComposerProps = {
  text: string;
  onChangeText: (text: string) => void;
  onSend: () => void;
  isListening: boolean;
  onToggleListening: () => void;
  onAttachImage: () => void;
  hasImage?: boolean;
  sending?: boolean;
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
}: ChatComposerProps) {
  const colors = useColors();
  const styles = useThemedStyles(makeStyles);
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
          <Ionicons name="add" size={28} color={colors.primary} />
        </Pressable>

        {/* 2. Multiline Text Input */}
        <TextInput
          value={text}
          onChangeText={onChangeText}
          placeholder="Ask about crops, weather or your plan..."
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
              size={20}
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
    paddingBottom: 10,
    paddingTop: 4,
  },
  composerCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 32,
    paddingHorizontal: 6,
    paddingVertical: 6,

    // Soft shadow glow
    shadowColor: colors.text,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.08,
    shadowRadius: 10,
    elevation: 3,
  },
  attachBtn: {
    width: 58,
    height: 58,
    minWidth: 60,
    minHeight: 60,
    borderRadius: 29,
    backgroundColor: colors.paleSage,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 6,
  },
  attachBtnPressed: {
    backgroundColor: colors.lightGreen,
  },
  input: {
    flex: 1,
    fontFamily: fonts.body,
    fontSize: 15,
    color: colors.text,
    maxHeight: 100,
    minHeight: 44,
    paddingVertical: 8,
    paddingHorizontal: 4,
  },
  controlsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10, // At least 8-10px spacing between mic and send
    marginLeft: 6,
  },
  sendButton: {
    width: 58,
    height: 58,
    minWidth: 60,
    minHeight: 60,
    borderRadius: 29,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',

    // Shadow for send button
    shadowColor: colors.primary,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 4,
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
    marginLeft: 2,
  },
});
