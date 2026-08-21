import { Ionicons } from '@expo/vector-icons';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useEffect, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import LanguageCard from '../auth/components/select-language/LanguageCard';
import { LANGUAGES } from '../auth/constants/languages';
import { getProfileHubCopy } from '../i18n/profileHub';
import { getLanguageId, saveLanguageId } from '../services/userStore';
import type { ThemeColors } from '../theme/colors';
import { useColors, useThemedStyles } from '../theme/ThemeProvider';
import { fonts } from '../theme/typography';
import { spacing } from '../theme/spacing';
import type { ProfileStackParamList } from '../types';

type Props = NativeStackScreenProps<ProfileStackParamList, 'ChangeLanguage'>;

export function ChangeLanguageScreen({ navigation }: Props) {
  const colors = useColors();
  const styles = useThemedStyles(makeStyles);
  const [languageId, setLanguageId] = useState('en');
  const [draftId, setDraftId] = useState('en');
  const hub = getProfileHubCopy(languageId);
  const isIndic = languageId === 'hi' || languageId === 'gu';

  useEffect(() => {
    getLanguageId().then((lang) => {
      setLanguageId(lang);
      setDraftId(lang);
    });
  }, []);

  async function useThisLanguage() {
    await saveLanguageId(draftId);
    setLanguageId(draftId);
    navigation.goBack();
  }

  return (
    <View style={styles.screen}>
      <SafeAreaView style={styles.safe} edges={['top']}>
        <View style={styles.topBar}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={hub.back}
            onPress={() => navigation.goBack()}
            style={styles.iconBtn}
          >
            <Ionicons name="chevron-back" size={22} color={colors.primary} />
          </Pressable>
          <Text style={styles.topTitle}>{hub.changeLanguageTitle}</Text>
          <View style={styles.sideSpacer} />
        </View>

        <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
          <Text style={[styles.heading, isIndic && styles.headingIndic]}>
            {hub.changeLanguageTitle}
          </Text>
          <Text style={styles.lede}>{hub.changeLanguageLede}</Text>

          {LANGUAGES.map((lang) => (
            <LanguageCard
              key={lang.id}
              language={lang}
              selected={draftId === lang.id}
              onPress={() => setDraftId(lang.id)}
              style={styles.langCard}
            />
          ))}

          <Pressable style={styles.useBtn} onPress={useThisLanguage}>
            <Text style={styles.useBtnText}>{hub.useThisLanguage}</Text>
          </Pressable>
        </ScrollView>
      </SafeAreaView>
    </View>
  );
}

const makeStyles = (colors: ThemeColors) =>
  StyleSheet.create({
    screen: { flex: 1, backgroundColor: colors.background },
    safe: { flex: 1 },
    topBar: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      paddingHorizontal: spacing.screen,
      paddingTop: spacing.md,
      paddingBottom: spacing.sm,
    },
    iconBtn: {
      width: 44,
      height: 44,
      borderRadius: 12,
      borderWidth: 1,
      borderColor: colors.border,
      backgroundColor: colors.surface,
      alignItems: 'center',
      justifyContent: 'center',
    },
    sideSpacer: {
      width: 44,
      height: 44,
    },
    topTitle: {
      color: colors.primary,
      fontFamily: fonts.semibold,
      fontSize: 17,
    },
    content: {
      paddingHorizontal: spacing.screen,
      paddingTop: spacing.md,
      paddingBottom: spacing.xxl,
    },
    heading: {
      fontFamily: fonts.cursive,
      fontSize: 34,
      color: colors.primary,
      textAlign: 'center',
      marginBottom: spacing.xs,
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
      marginBottom: spacing.lg,
    },
    langCard: { marginVertical: 8 },
    useBtn: {
      minHeight: 54,
      borderRadius: 14,
      backgroundColor: colors.primary,
      alignItems: 'center',
      justifyContent: 'center',
      marginTop: spacing.lg,
      paddingHorizontal: 24,
      paddingVertical: 16,
    },
    useBtnText: {
      color: colors.onPrimary,
      fontFamily: fonts.bold,
      fontSize: 16,
    },
  });
