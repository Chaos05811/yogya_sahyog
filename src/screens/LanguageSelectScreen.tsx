import { useState } from 'react';
import {
  ScrollView,
  View,
  TouchableOpacity,
  Text,
  StyleSheet,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';

import BackgroundAnimation from '../auth/components/select-language/BackgroundAnimation';
import BrandHeader from '../auth/components/select-language/BrandHeader';
import LanguageCard from '../auth/components/select-language/LanguageCard';
import { LANGUAGES } from '../auth/constants/languages';
import { saveLanguageId } from '../services/userStore';
import type { ThemeColors } from '../theme/colors';
import { useThemedStyles } from '../theme/ThemeProvider';
import type { RootStackParamList } from '../types';

type Props = NativeStackScreenProps<RootStackParamList, 'LanguageSelect'>;

export function LanguageSelectScreen({ navigation }: Props) {
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const styles = useThemedStyles(makeStyles);
  const insets = useSafeAreaInsets();

  async function handleContinue() {
    if (!selectedId) {
      return;
    }
    await saveLanguageId(selectedId);
    navigation.navigate('Login', { languageId: selectedId });
  }

  const selectedLanguage = LANGUAGES.find((lang) => lang.id === selectedId);

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <BackgroundAnimation />

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        <BrandHeader />

        <View style={styles.cardSection}>
          {LANGUAGES.map((lang) => (
            <LanguageCard
              key={lang.id}
              language={lang}
              selected={selectedId === lang.id}
              onPress={() => setSelectedId(lang.id)}
            />
          ))}
        </View>
      </ScrollView>

      <View style={[styles.footer, { paddingBottom: Math.max(insets.bottom, 12) + 16 }]}>
        <TouchableOpacity
          style={[styles.continueButton, !selectedId && styles.continueButtonDisabled]}
          onPress={handleContinue}
          disabled={!selectedId}
          activeOpacity={0.85}
          accessibilityRole="button"
          accessibilityLabel={
            selectedLanguage
              ? `Continue with ${selectedLanguage.nativeLabel}`
              : 'Continue — please select a language first'
          }
          accessibilityState={{ disabled: !selectedId }}
        >
          <Text style={[styles.continueText, !selectedId && styles.continueTextDisabled]}>
            Continue
          </Text>
          <View style={styles.arrowWrapper}>
            <Text style={[styles.arrowText, !selectedId && styles.continueTextDisabled]}>→</Text>
          </View>
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
}

const makeStyles = (colors: ThemeColors) =>
  StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: colors.background,
  },
  scroll: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: 24,
    paddingTop: 32,
    paddingBottom: 16,
  },
  cardSection: {
    marginTop: 24,
  },
  footer: {
    paddingHorizontal: 24,
    paddingTop: 16,
    backgroundColor: colors.background,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  continueButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.primary,
    borderRadius: 14,
    paddingVertical: 18,
    paddingHorizontal: 24,
    shadowColor: colors.primary,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.35,
    shadowRadius: 8,
    elevation: 6,
  },
  continueButtonDisabled: {
    backgroundColor: colors.border,
    shadowOpacity: 0,
    elevation: 0,
  },
  continueText: {
    fontSize: 17,
    fontWeight: '700',
    color: colors.onPrimary,
    letterSpacing: 0.3,
  },
  continueTextDisabled: {
    color: colors.textMuted,
  },
  arrowWrapper: {
    marginLeft: 8,
  },
  arrowText: {
    fontSize: 18,
    color: colors.onPrimary,
    fontWeight: '600',
  },
});
