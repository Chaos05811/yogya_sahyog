import React from 'react';
import { Image, Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import type { ThemeColors } from '../../theme/colors';
import { useColors, useThemedStyles } from '../../theme/ThemeProvider';
import { fonts } from '../../theme/typography';
import { getAskAiCopy } from '../../i18n/askAi';

type SelectedImagePreviewProps = {
  imageUri: string;
  onRemove: () => void;
  languageId?: string;
};

export function SelectedImagePreview({
  imageUri,
  onRemove,
  languageId = 'en',
}: SelectedImagePreviewProps) {
  const colors = useColors();
  const styles = useThemedStyles(makeStyles);
  const copy = getAskAiCopy(languageId);
  return (
    <View style={styles.container}>
      <View style={styles.previewBox}>
        <Image
          source={{ uri: imageUri }}
          style={styles.thumbnail}
          resizeMode="cover"
          accessibilityLabel="Selected crop image"
        />

        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Remove selected image"
          accessibilityHint="Removes the attached image from the message"
          onPress={onRemove}
          style={styles.removeBtn}
        >
          <Ionicons name="close" size={14} color={colors.surface} />
        </Pressable>
      </View>

      <View style={styles.labelBox}>
        <Ionicons name="image-outline" size={14} color={colors.primary} />
        <Text style={styles.labelText}>{copy.imageSelected}</Text>
      </View>
    </View>
  );
}

const makeStyles = (colors: ThemeColors) =>
  StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: colors.selectedCard,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 16,
    padding: 10,
    marginHorizontal: 16,
    marginBottom: 8,
  },
  previewBox: {
    position: 'relative',
    width: 84,
    height: 84,
  },
  thumbnail: {
    width: 84,
    height: 84,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.border,
  },
  removeBtn: {
    position: 'absolute',
    top: -6,
    right: -6,
    width: 26,
    height: 26,
    borderRadius: 13,
    backgroundColor: colors.primary,
    borderWidth: 2,
    borderColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',

    // Soft shadow
    shadowColor: colors.text,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 3,
    elevation: 3,
  },
  labelBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  labelText: {
    fontFamily: fonts.medium,
    fontSize: 13,
    color: colors.primary,
  },
});
