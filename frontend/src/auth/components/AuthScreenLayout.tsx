import React, { createContext, useState } from 'react';
import {
  KeyboardAvoidingView,
  ScrollView,
  View,
  Text,
  TouchableOpacity,
  Image,
  Platform,
  StyleSheet,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { Ionicons } from '@expo/vector-icons';
import AnimatedAgricultureBackground from './AnimatedAgricultureBackground';
import GlowCard from './GlowCard';
import { FontSize, Radius, Spacing, getFontFamily } from '../constants/theme';
import { useColors, useThemedStyles } from '../../theme/ThemeProvider';
import type { ThemeColors } from '../../theme/colors';
import { getTranslations } from '../data/auth-translations';
import { LANGUAGES } from '../constants/languages';
import type { RootStackParamList } from '../../types';

export const AuthFocusContext = createContext<{
  setFormFocused: (focused: boolean) => void;
}>({ setFormFocused: () => {} });

type Props = {
  languageId: string;
  heading: string;
  description: string;
  /** Pass fontFamily override for non-English scripts */
  headingFont?: string;
  showBackButton?: boolean;
  onBack?: () => void;
  children: React.ReactNode;
};

/**
 * AuthScreenLayout — Shared wrapper for Login, Sign-Up and Forgot-Password.
 *
 * Contains:
 *  - AnimatedAgricultureBackground (absolutely positioned)
 *  - SafeAreaView
 *  - KeyboardAvoidingView
 *  - ScrollView
 *  - Language indicator pill
 *  - Optional Back button
 *  - Logo
 *  - Heading + description
 *  - GlowCard wrapped Form card
 */
export default function AuthScreenLayout({
  languageId,
  heading,
  description,
  headingFont,
  showBackButton = false,
  onBack,
  children,
}: Props) {
  const Colors = useColors();
  const styles = useThemedStyles(makeStyles);
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const t = getTranslations(languageId);
  const lang = LANGUAGES.find((l) => l.id === languageId);
  const [isFormFocused, setIsFormFocused] = useState(false);

  const handleChangeLang = () => {
    navigation.navigate('LanguageSelect');
  };

  const handleBack = () => {
    if (onBack) {
      onBack();
    } else {
      navigation.goBack();
    }
  };

  return (
    <AuthFocusContext.Provider value={{ setFormFocused: setIsFormFocused }}>
      <SafeAreaView style={styles.safe}>
        {/* Decorative background — absolute, no pointer events */}
        <AnimatedAgricultureBackground />

        <KeyboardAvoidingView
          style={styles.flex}
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
          keyboardVerticalOffset={Platform.OS === 'ios' ? 0 : 20}
        >
          {/* ── Top bar: back + language indicator ── */}
          <View style={styles.topBar}>
            {showBackButton ? (
              <TouchableOpacity
                style={styles.backButton}
                onPress={handleBack}
                accessibilityRole="button"
                accessibilityLabel={t.back}
              >
                <Ionicons name="arrow-back" size={20} color={Colors.primary} />
                <Text style={styles.backText}>{t.back}</Text>
              </TouchableOpacity>
            ) : (
              <View style={styles.backPlaceholder} />
            )}

            <TouchableOpacity
              style={styles.langPill}
              onPress={handleChangeLang}
              accessibilityRole="button"
              accessibilityLabel={t.changeLanguage}
            >
              <Ionicons name="globe-outline" size={13} color={Colors.primary} />
              <Text style={[styles.langText, { fontFamily: getFontFamily(languageId, '600') }]}>
                {lang?.nativeLabel ?? t.changeLanguage}
              </Text>
            </TouchableOpacity>
          </View>

          <ScrollView
            style={styles.scroll}
            contentContainerStyle={styles.scrollContent}
            showsVerticalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
            bounces={false}
          >
            {/* ── Logo ── */}
            <View style={styles.logoWrapper}>
              <Image
                source={require('../../../assets/images/yogya-sahyog-logo.png')}
                style={styles.logo}
                resizeMode="contain"
              />
            </View>

            {/* ── Heading + description ── */}
            <Text
              style={[
                styles.heading,
                { fontFamily: getFontFamily(languageId, '700') },
              ]}
            >
              {heading}
            </Text>
            <Text style={[styles.description, { fontFamily: getFontFamily(languageId, '400') }]}>
              {description}
            </Text>

            {/* ── Form card wrapped in GlowCard ── */}
            <GlowCard variant="authCard" isFocused={isFormFocused} borderRadius={Radius.card}>
              <View style={styles.card}>{children}</View>
            </GlowCard>

            {/* Bottom spacing so last button clears the keyboard */}
            <View style={{ height: 40 }} />
          </ScrollView>
        </KeyboardAvoidingView>
      </SafeAreaView>
    </AuthFocusContext.Provider>
  );
}

const makeStyles = (Colors: ThemeColors) =>
  StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: Colors.bg,
  },
  flex: {
    flex: 1,
  },

  // ── Top bar ──────────────────────────────────────────────────────────────
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: Spacing.screenH,
    paddingTop: 12,
    paddingBottom: 4,
  },
  backButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 8,
    paddingRight: 12,
  },
  backText: {
    fontSize: 15,
    fontWeight: '600',
    color: Colors.primary,
    marginLeft: 4,
  },
  backPlaceholder: {
    width: 60,
  },
  langPill: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.paleSage,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: Radius.pill,
    paddingHorizontal: 10,
    paddingVertical: 5,
    gap: 4,
  },
  langText: {
    fontSize: 12,
    fontWeight: '600',
    color: Colors.primary,
  },

  // ── Scroll ───────────────────────────────────────────────────────────────
  scroll: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: Spacing.screenH,
    paddingTop: 12,
    paddingBottom: 24,
  },

  // ── Logo ─────────────────────────────────────────────────────────────────
  logoWrapper: {
    alignItems: 'center',
    marginBottom: 20,
  },
  logo: {
    width: 200,
    height: 70,
  },

  // ── Heading ───────────────────────────────────────────────────────────────
  heading: {
    fontSize: FontSize.heading,
    fontWeight: '700',
    color: Colors.mainText,
    textAlign: 'center',
    letterSpacing: -0.3,
    marginBottom: 8,
  },
  description: {
    fontSize: FontSize.body,
    color: Colors.mutedText,
    textAlign: 'center',
    lineHeight: 22,
    marginBottom: 24,
    paddingHorizontal: 8,
  },

  // ── Form card ─────────────────────────────────────────────────────────────
  card: {
    backgroundColor: Colors.white,
    padding: 20,
  },
});
