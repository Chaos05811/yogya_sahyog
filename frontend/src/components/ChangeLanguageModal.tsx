import { useEffect, useState } from 'react';
import {
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import LanguageCard from '../auth/components/select-language/LanguageCard';
import { LANGUAGES } from '../auth/constants/languages';
import { getHomeCopy } from '../i18n/home';
import { saveLanguageId } from '../services/userStore';
import type { ThemeColors } from '../theme/colors';
import { useThemedStyles } from '../theme/ThemeProvider';
import { spacing } from '../theme/spacing';
import { fonts } from '../theme/typography';

type Props = {
  visible: boolean;
  languageId: string;
  onClose: () => void;
  onChanged: (languageId: string) => void;
};

export function ChangeLanguageModal({ visible, languageId, onClose, onChanged }: Props) {
  const insets = useSafeAreaInsets();
  const styles = useThemedStyles(makeStyles);
  const [draftId, setDraftId] = useState(languageId);
  const copy = getHomeCopy(languageId);
  const isIndic = languageId === 'hi' || languageId === 'gu';
  const selectedLanguage = LANGUAGES.find((lang) => lang.id === draftId);
  const canSave = Boolean(draftId);

  useEffect(() => {
    if (visible) {
      setDraftId(languageId);
    }
  }, [visible, languageId]);

  async function useThisLanguage() {
    if (!draftId) {
      return;
    }
    await saveLanguageId(draftId);
    onChanged(draftId);
    onClose();
  }

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <View style={styles.backdrop}>
        <Pressable style={StyleSheet.absoluteFill} onPress={onClose} accessibilityLabel={copy.close} />
        <View style={[styles.sheet, { paddingBottom: Math.max(insets.bottom, 12) + 12 }]}>
          <Text style={[styles.heading, isIndic && styles.headingIndic]}>{copy.changeLanguageTitle}</Text>
          <Text style={styles.lede}>{copy.changeLanguageLede}</Text>

          <ScrollView
            style={styles.cardScroll}
            contentContainerStyle={styles.cardSection}
            showsVerticalScrollIndicator={false}
          >
            {LANGUAGES.map((lang) => (
              <LanguageCard
                key={lang.id}
                language={lang}
                selected={draftId === lang.id}
                onPress={() => setDraftId(lang.id)}
                style={styles.langCard}
              />
            ))}
          </ScrollView>

          <Pressable
            style={[styles.useBtn, !canSave && styles.useBtnDisabled]}
            onPress={useThisLanguage}
            disabled={!canSave}
            accessibilityRole="button"
            accessibilityLabel={
              selectedLanguage
                ? `${copy.useThisLanguage} — ${selectedLanguage.nativeLabel}`
                : copy.useThisLanguage
            }
          >
            <Text style={[styles.useBtnText, !canSave && styles.useBtnTextDisabled]}>
              {copy.useThisLanguage}
            </Text>
          </Pressable>

          <Pressable onPress={onClose} style={styles.closeBtn} accessibilityRole="button">
            <Text style={styles.closeText}>{copy.close}</Text>
          </Pressable>
        </View>
      </View>
    </Modal>
  );
}

const makeStyles = (colors: ThemeColors) =>
  StyleSheet.create({
    backdrop: {
      flex: 1,
      backgroundColor: colors.overlay,
      justifyContent: 'flex-end',
    },
    sheet: {
      marginHorizontal: spacing.screen,
      marginBottom: spacing.sm,
      backgroundColor: colors.background,
      borderRadius: 20,
      borderWidth: 1,
      borderColor: colors.border,
      paddingHorizontal: spacing.card,
      paddingTop: spacing.lg,
      maxHeight: '88%',
    },
    heading: {
      fontFamily: fonts.cursive,
      fontSize: 34,
      color: colors.primary,
      textAlign: 'center',
      marginBottom: spacing.xs,
      paddingHorizontal: spacing.sm,
    },
    headingIndic: {
      fontFamily: fonts.semibold,
      fontSize: 22,
      lineHeight: 30,
    },
    lede: {
      color: colors.textMuted,
      fontFamily: fonts.body,
      fontSize: 14,
      lineHeight: 20,
      textAlign: 'center',
      marginBottom: spacing.md,
      paddingHorizontal: spacing.sm,
    },
    cardScroll: {
      maxHeight: 380,
    },
    cardSection: {
      paddingVertical: spacing.sm,
      paddingHorizontal: 6,
    },
    langCard: {
      marginVertical: 8,
    },
    useBtn: {
      minHeight: 54,
      borderRadius: 14,
      backgroundColor: colors.primary,
      alignItems: 'center',
      justifyContent: 'center',
      marginTop: spacing.md,
      marginHorizontal: spacing.xs,
      paddingVertical: 16,
      paddingHorizontal: 24,
    },
    useBtnDisabled: {
      backgroundColor: colors.border,
    },
    useBtnText: {
      color: colors.onPrimary,
      fontFamily: fonts.bold,
      fontSize: 16,
    },
    useBtnTextDisabled: {
      color: colors.textMuted,
    },
    closeBtn: {
      minHeight: 48,
      alignItems: 'center',
      justifyContent: 'center',
      marginTop: 8,
      paddingVertical: 12,
      paddingHorizontal: 24,
    },
    closeText: {
      color: colors.primary,
      fontFamily: fonts.semibold,
      fontSize: 15,
    },
  });
