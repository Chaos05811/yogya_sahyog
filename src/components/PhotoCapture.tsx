import { Ionicons } from '@expo/vector-icons';
import { Image, Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import type { PhotoSource } from '../services/photoPicker';
import type { ThemeColors } from '../theme/colors';
import { useColors, useThemedStyles } from '../theme/ThemeProvider';
import { spacing } from '../theme/spacing';
import { fonts } from '../theme/typography';

export type PhotoCaptureCopy = {
  camera: string;
  gallery: string;
  cancel: string;
  photoSourceTitle: string;
  photoSourceLede: string;
  retake: string;
  ok: string;
  back: string;
};

type SourceProps = {
  visible: boolean;
  copy: PhotoCaptureCopy;
  onClose: () => void;
  onPick: (source: PhotoSource) => void;
};

export function PhotoSourceSheet({ visible, copy, onClose, onPick }: SourceProps) {
  const styles = useThemedStyles(makeStyles);

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <Pressable style={styles.sourceBackdrop} onPress={onClose}>
        <Pressable style={styles.sourceSheet} onPress={() => {}}>
          <Text style={styles.sourceTitle}>{copy.photoSourceTitle}</Text>
          <Text style={styles.sourceLede}>{copy.photoSourceLede}</Text>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={copy.camera}
            onPress={() => onPick('camera')}
            style={styles.sourcePrimary}
          >
            <Ionicons name="camera-outline" size={22} color={styles.sourcePrimaryText.color} />
            <Text style={styles.sourcePrimaryText}>{copy.camera}</Text>
          </Pressable>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={copy.gallery}
            onPress={() => onPick('gallery')}
            style={styles.sourceSecondary}
          >
            <Ionicons name="images-outline" size={22} color={styles.sourceSecondaryText.color} />
            <Text style={styles.sourceSecondaryText}>{copy.gallery}</Text>
          </Pressable>
          <Pressable onPress={onClose} style={styles.sourceCancel}>
            <Text style={styles.sourceCancelText}>{copy.cancel}</Text>
          </Pressable>
        </Pressable>
      </Pressable>
    </Modal>
  );
}

type ReviewProps = {
  uri: string | null;
  copy: PhotoCaptureCopy;
  onBack: () => void;
  onRetake: () => void;
  onOk: () => void;
};

export function PhotoReviewModal({ uri, copy, onBack, onRetake, onOk }: ReviewProps) {
  const colors = useColors();
  const styles = useThemedStyles(makeStyles);

  return (
    <Modal visible={Boolean(uri)} animationType="slide" onRequestClose={onBack}>
      <View style={styles.reviewScreen}>
        <SafeAreaView style={styles.reviewSafe}>
          <View style={styles.reviewTop}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={copy.back}
              onPress={onBack}
              style={styles.backBtn}
            >
              <Ionicons name="chevron-back" size={22} color={colors.primary} />
            </Pressable>
          </View>

          {uri ? (
            <Image source={{ uri }} style={styles.reviewImage} resizeMode="contain" />
          ) : (
            <View style={styles.reviewImage} />
          )}

          <View style={styles.reviewActions}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={copy.retake}
              onPress={onRetake}
              style={styles.reviewSecondary}
            >
              <Text style={styles.reviewSecondaryText}>{copy.retake}</Text>
            </Pressable>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={copy.ok}
              onPress={onOk}
              style={styles.reviewPrimary}
            >
              <Text style={styles.reviewPrimaryText}>{copy.ok}</Text>
            </Pressable>
          </View>
        </SafeAreaView>
      </View>
    </Modal>
  );
}

const makeStyles = (colors: ThemeColors) =>
  StyleSheet.create({
    sourceBackdrop: {
      flex: 1,
      backgroundColor: colors.overlay,
      justifyContent: 'flex-end',
    },
    sourceSheet: {
      backgroundColor: colors.surface,
      borderTopLeftRadius: 20,
      borderTopRightRadius: 20,
      paddingHorizontal: spacing.lg,
      paddingTop: spacing.lg,
      paddingBottom: spacing.xl,
    },
    sourceTitle: {
      color: colors.text,
      fontFamily: fonts.semibold,
      fontSize: 18,
      textAlign: 'center',
      marginBottom: spacing.xs,
    },
    sourceLede: {
      color: colors.textMuted,
      fontFamily: fonts.body,
      fontSize: 14,
      textAlign: 'center',
      marginBottom: spacing.lg,
    },
    sourcePrimary: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: 8,
      minHeight: 54,
      borderRadius: 14,
      backgroundColor: colors.primary,
      marginBottom: spacing.sm,
      paddingHorizontal: spacing.lg,
    },
    sourcePrimaryText: {
      color: colors.onPrimary,
      fontFamily: fonts.bold,
      fontSize: 16,
    },
    sourceSecondary: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: 8,
      minHeight: 54,
      borderRadius: 14,
      borderWidth: 1,
      borderColor: colors.border,
      backgroundColor: colors.background,
      marginBottom: spacing.sm,
      paddingHorizontal: spacing.lg,
    },
    sourceSecondaryText: {
      color: colors.primary,
      fontFamily: fonts.semibold,
      fontSize: 16,
    },
    sourceCancel: {
      minHeight: 48,
      alignItems: 'center',
      justifyContent: 'center',
      paddingHorizontal: spacing.md,
    },
    sourceCancelText: {
      color: colors.textMuted,
      fontFamily: fonts.semibold,
      fontSize: 15,
    },
    reviewScreen: {
      flex: 1,
      backgroundColor: colors.background,
    },
    reviewSafe: {
      flex: 1,
    },
    reviewTop: {
      flexDirection: 'row',
      alignItems: 'center',
      paddingHorizontal: spacing.screen,
      paddingVertical: spacing.sm,
    },
    backBtn: {
      width: 44,
      height: 44,
      borderRadius: 12,
      borderWidth: 1,
      borderColor: colors.border,
      backgroundColor: colors.surface,
      alignItems: 'center',
      justifyContent: 'center',
    },
    reviewImage: {
      flex: 1,
      marginHorizontal: spacing.screen,
      marginVertical: spacing.sm,
      borderRadius: 16,
      backgroundColor: colors.paleSage,
    },
    reviewActions: {
      flexDirection: 'row',
      gap: spacing.md,
      paddingHorizontal: spacing.screen,
      paddingBottom: spacing.lg,
      paddingTop: spacing.sm,
    },
    reviewSecondary: {
      flex: 1,
      minHeight: 52,
      borderRadius: 14,
      borderWidth: 1,
      borderColor: colors.border,
      alignItems: 'center',
      justifyContent: 'center',
      paddingHorizontal: spacing.md,
    },
    reviewSecondaryText: {
      color: colors.text,
      fontFamily: fonts.semibold,
      fontSize: 16,
    },
    reviewPrimary: {
      flex: 1,
      minHeight: 52,
      borderRadius: 14,
      backgroundColor: colors.primary,
      alignItems: 'center',
      justifyContent: 'center',
      paddingHorizontal: spacing.md,
    },
    reviewPrimaryText: {
      color: colors.onPrimary,
      fontFamily: fonts.bold,
      fontSize: 16,
    },
  });
