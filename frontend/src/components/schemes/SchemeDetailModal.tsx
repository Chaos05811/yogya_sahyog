import { Ionicons } from '@expo/vector-icons';
import { useEffect, useState } from 'react';
import {
  Linking,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useLanguageId } from '../../hooks/useLiveCopy';
import { getQuickHelpCopy } from '../../i18n/quickHelp';
import { translateSchemeBatch, type SchemeRecord } from '../../services/schemes';
import type { ThemeColors } from '../../theme/colors';
import { useColors, useThemedStyles } from '../../theme/ThemeProvider';
import { fonts } from '../../theme/typography';
import { spacing } from '../../theme/spacing';

type SchemeDetailModalProps = {
  scheme: SchemeRecord | null;
  visible: boolean;
  onClose: () => void;
  onSchemeTranslated?: (scheme: SchemeRecord) => void;
};

function Section({
  title,
  body,
  styles,
}: {
  title: string;
  body?: string;
  styles: ReturnType<typeof makeStyles>;
}) {
  if (!body?.trim()) {
    return null;
  }
  return (
    <View style={styles.section}>
      <Text style={styles.sectionTitle}>{title}</Text>
      <Text style={styles.sectionBody}>{body.trim()}</Text>
    </View>
  );
}

export function SchemeDetailModal({
  scheme,
  visible,
  onClose,
  onSchemeTranslated,
}: SchemeDetailModalProps) {
  const colors = useColors();
  const styles = useThemedStyles(makeStyles);
  const insets = useSafeAreaInsets();
  const languageId = useLanguageId() ?? 'en';
  const ui = getQuickHelpCopy(languageId).schemeDetail;
  const [display, setDisplay] = useState<SchemeRecord | null>(scheme);

  useEffect(() => {
    setDisplay(scheme);
  }, [scheme?.id, visible]);

  useEffect(() => {
    if (!visible || !scheme || !languageId || languageId === 'en') {
      return;
    }
    let alive = true;
    void translateSchemeBatch([scheme], languageId, 'full').then((translated) => {
      if (!alive || !translated[0]) {
        return;
      }
      setDisplay(translated[0]);
      onSchemeTranslated?.(translated[0]);
    });
    return () => {
      alive = false;
    };
  }, [visible, scheme?.id, languageId]);

  if (!scheme || !display) {
    return null;
  }

  const locationLabel =
    !display.state || display.state === 'all' ? ui.allIndia : display.state;
  const casteLabel =
    !display.caste || display.caste === 'all' ? ui.allFarmers : display.caste.toUpperCase();

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <View style={styles.backdrop}>
        <Pressable style={styles.dismiss} onPress={onClose} accessibilityLabel={ui.close} />
        <View style={[styles.sheet, { paddingBottom: Math.max(insets.bottom, 16) + 8 }]}>
          <View style={styles.handle} />
          <View style={styles.top}>
            <View style={styles.topCopy}>
              <Text style={styles.eyebrow}>{ui.eyebrow}</Text>
              <Text style={styles.title}>{display.name}</Text>
              {display.fullName && display.fullName !== display.name ? (
                <Text style={styles.fullName}>{display.fullName}</Text>
              ) : null}
            </View>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={ui.close}
              onPress={onClose}
              style={styles.close}
            >
              <Ionicons name="close" size={20} color={colors.primary} />
            </Pressable>
          </View>

          <ScrollView
            style={styles.scroll}
            contentContainerStyle={styles.scrollContent}
            showsVerticalScrollIndicator={false}
          >
            <View style={styles.metaRow}>
              <View style={styles.metaChip}>
                <Text style={styles.metaChipText}>{locationLabel}</Text>
              </View>
              <View style={styles.metaChip}>
                <Text style={styles.metaChipText}>{casteLabel}</Text>
              </View>
              {display.level ? (
                <View style={styles.metaChip}>
                  <Text style={styles.metaChipText}>{display.level}</Text>
                </View>
              ) : null}
            </View>

            <Section title={ui.offers} body={display.benefit || display.summary} styles={styles} />
            <Section
              title={ui.who}
              body={display.eligibilityFull || display.eligibility}
              styles={styles}
            />
            <Section title={ui.about} body={display.details || display.summary} styles={styles} />
            <Section
              title={ui.benefits}
              body={display.benefitsFull || display.benefit}
              styles={styles}
            />
            <Section title={ui.exclusions} body={display.exclusions} styles={styles} />
            <Section title={ui.apply} body={display.application} styles={styles} />

            <Text style={styles.note}>{ui.note}</Text>
          </ScrollView>

          {display.url ? (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={ui.openOfficial}
              onPress={() => {
                void Linking.openURL(display.url);
              }}
              style={styles.cta}
            >
              <Text style={styles.ctaText}>{ui.openOfficial}</Text>
              <Ionicons name="open-outline" size={18} color={colors.onPrimary} />
            </Pressable>
          ) : null}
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
    dismiss: {
      flex: 1,
    },
    sheet: {
      maxHeight: '88%',
      backgroundColor: colors.surface,
      borderTopLeftRadius: 24,
      borderTopRightRadius: 24,
      borderWidth: 1,
      borderColor: colors.border,
      paddingHorizontal: spacing.screen,
      paddingTop: 10,
    },
    handle: {
      alignSelf: 'center',
      width: 44,
      height: 4,
      borderRadius: 999,
      backgroundColor: colors.border,
      marginBottom: 10,
    },
    top: {
      flexDirection: 'row',
      alignItems: 'flex-start',
      gap: 12,
      marginBottom: 8,
    },
    topCopy: {
      flex: 1,
    },
    eyebrow: {
      color: colors.secondary,
      fontFamily: fonts.semibold,
      fontSize: 12,
      marginBottom: 4,
    },
    title: {
      color: colors.primary,
      fontFamily: fonts.semibold,
      fontSize: 20,
      lineHeight: 26,
    },
    fullName: {
      marginTop: 4,
      color: colors.textMuted,
      fontFamily: fonts.body,
      fontSize: 13,
      lineHeight: 18,
    },
    close: {
      width: 44,
      height: 44,
      borderRadius: 14,
      borderWidth: 1,
      borderColor: colors.border,
      backgroundColor: colors.paleSage,
      alignItems: 'center',
      justifyContent: 'center',
    },
    scroll: {
      flexGrow: 0,
    },
    scrollContent: {
      paddingBottom: 12,
      gap: 12,
    },
    metaRow: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      gap: 8,
      marginBottom: 4,
    },
    metaChip: {
      backgroundColor: colors.paleSage,
      borderRadius: 999,
      paddingHorizontal: 10,
      paddingVertical: 6,
    },
    metaChipText: {
      color: colors.primary,
      fontFamily: fonts.medium,
      fontSize: 12,
    },
    section: {
      backgroundColor: colors.chipBg,
      borderRadius: 16,
      borderWidth: 1,
      borderColor: colors.border,
      padding: 14,
    },
    sectionTitle: {
      color: colors.primary,
      fontFamily: fonts.semibold,
      fontSize: 13,
      marginBottom: 6,
    },
    sectionBody: {
      color: colors.text,
      fontFamily: fonts.body,
      fontSize: 15,
      lineHeight: 22,
    },
    note: {
      color: colors.textMuted,
      fontFamily: fonts.body,
      fontSize: 13,
      lineHeight: 19,
      marginTop: 4,
    },
    cta: {
      marginTop: 8,
      minHeight: 52,
      borderRadius: 16,
      backgroundColor: colors.primary,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: 8,
      paddingHorizontal: 16,
    },
    ctaText: {
      color: colors.onPrimary,
      fontFamily: fonts.semibold,
      fontSize: 16,
    },
  });
