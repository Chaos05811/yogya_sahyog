import { useState } from 'react';
import {
  ScrollView,
  View,
  TouchableOpacity,
  Text,
  StyleSheet,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';

import BackgroundAnimation from '../auth/components/select-language/BackgroundAnimation';
import BrandHeader from '../auth/components/select-language/BrandHeader';
import LanguageCard from '../auth/components/select-language/LanguageCard';
import { LANGUAGES } from '../auth/constants/languages';
import { saveLanguageId } from '../services/userStore';
import type { RootStackParamList } from '../types';

type Props = NativeStackScreenProps<RootStackParamList, 'LanguageSelect'>;

export function LanguageSelectScreen({ navigation }: Props) {
  const [selectedId, setSelectedId] = useState<string | null>(null);

  async function handleContinue() {
    if (!selectedId) {
      return;
    }
    await saveLanguageId(selectedId);
    navigation.navigate('Login', { languageId: selectedId });
  }

  const selectedLanguage = LANGUAGES.find((lang) => lang.id === selectedId);

  return (
    <SafeAreaView style={styles.safe}>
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

      <View style={styles.footer}>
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

const PRIMARY = '#075B20';
const BG = '#FBFCF7';
const MUTED_TEXT = '#607064';
const LIGHT_BORDER = '#D8E4D5';

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: BG,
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
    paddingTop: 12,
    paddingBottom: 24,
    backgroundColor: BG,
    borderTopWidth: 1,
    borderTopColor: LIGHT_BORDER,
  },
  continueButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: PRIMARY,
    borderRadius: 14,
    paddingVertical: 18,
    paddingHorizontal: 24,
    shadowColor: PRIMARY,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.35,
    shadowRadius: 8,
    elevation: 6,
  },
  continueButtonDisabled: {
    backgroundColor: '#D8E4D5',
    shadowOpacity: 0,
    elevation: 0,
  },
  continueText: {
    fontSize: 17,
    fontWeight: '700',
    color: '#FFFFFF',
    letterSpacing: 0.3,
  },
  continueTextDisabled: {
    color: MUTED_TEXT,
  },
  arrowWrapper: {
    marginLeft: 8,
  },
  arrowText: {
    fontSize: 18,
    color: '#FFFFFF',
    fontWeight: '600',
  },
});
