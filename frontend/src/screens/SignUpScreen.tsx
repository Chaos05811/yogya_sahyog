import { useState } from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { Ionicons } from '@expo/vector-icons';

import AuthScreenLayout from '../auth/components/AuthScreenLayout';
import FormInput from '../auth/components/FormInput';
import PasswordInput from '../auth/components/PasswordInput';
import PrimaryButton from '../auth/components/PrimaryButton';
import { getTranslations } from '../auth/data/auth-translations';
import { FontSize } from '../auth/constants/theme';
import { useColors, useThemedStyles } from '../theme/ThemeProvider';
import type { ThemeColors } from '../theme/colors';
import { signUpWithMobile } from '../services/firebaseAuth';
import { createFarmerProfile } from '../services/farmerProfile';
import type { RootStackParamList } from '../types';

type Props = NativeStackScreenProps<RootStackParamList, 'SignUp'>;

export function SignUpScreen({ navigation, route }: Props) {
  const Colors = useColors();
  const styles = useThemedStyles(makeStyles);
  const languageId = route.params?.languageId ?? 'en';
  const t = getTranslations(languageId);

  const [name, setName] = useState('');
  const [mobile, setMobile] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [terms, setTerms] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(false);

  function validate(): boolean {
    const nextErrors: Record<string, string> = {};

    if (!name.trim()) nextErrors.name = t.errorNameRequired;
    if (!mobile.trim()) {
      nextErrors.mobile = t.errorMobileRequired;
    } else if (mobile.length !== 10 || !/^\d{10}$/.test(mobile)) {
      nextErrors.mobile = t.errorMobileInvalid;
    }
    if (!password) {
      nextErrors.password = t.errorPasswordRequired;
    } else if (password.length < 8) {
      nextErrors.password = t.errorPasswordShort;
    }
    if (!confirmPassword) {
      nextErrors.confirmPassword = t.errorConfirmPasswordRequired;
    } else if (password && confirmPassword !== password) {
      nextErrors.confirmPassword = t.errorPasswordMismatch;
    }
    if (!terms) nextErrors.terms = t.errorTermsRequired;

    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  }

  function clearError(key: string) {
    setErrors((prev) => {
      const next = { ...prev };
      delete next[key];
      return next;
    });
  }

  async function handleSubmit() {
    if (!validate()) {
      return;
    }

    setLoading(true);
    try {
      await signUpWithMobile({ name, mobile, password, languageId });
      await createFarmerProfile({ name, phone_no: mobile });
      navigation.replace('Location');
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Could not create account.';
      setErrors({ mobile: message });
    } finally {
      setLoading(false);
    }
  }

  return (
    <AuthScreenLayout
      languageId={languageId}
      heading={t.signupHeading}
      description={t.signupDescription}
      showBackButton
    >
      <FormInput
        label={t.signupFullName}
        value={name}
        onChangeText={(value) => {
          setName(value);
          clearError('name');
        }}
        placeholder={t.signupFullNameHint}
        autoCapitalize="words"
        error={errors.name}
        returnKeyType="next"
        languageId={languageId}
      />

      <FormInput
        label={t.mobileNumber}
        value={mobile}
        onChangeText={(value) => {
          setMobile(value.replace(/\D/g, '').slice(0, 10));
          clearError('mobile');
        }}
        prefix="+91"
        keyboardType="number-pad"
        maxLength={10}
        placeholder={t.mobileHint}
        error={errors.mobile}
        returnKeyType="next"
        languageId={languageId}
      />

      <PasswordInput
        label={t.password}
        value={password}
        onChangeText={(value) => {
          setPassword(value);
          clearError('password');
        }}
        error={errors.password}
        languageId={languageId}
      />

      <PasswordInput
        label={t.signupConfirmPassword}
        value={confirmPassword}
        onChangeText={(value) => {
          setConfirmPassword(value);
          clearError('confirmPassword');
        }}
        error={errors.confirmPassword}
        languageId={languageId}
      />

      <TouchableOpacity
        style={styles.termsRow}
        onPress={() => {
          setTerms((value) => !value);
          clearError('terms');
        }}
        activeOpacity={0.8}
        accessibilityRole="checkbox"
        accessibilityState={{ checked: terms }}
      >
        <View style={[styles.checkbox, terms && styles.checkboxChecked]}>
          {terms ? <Ionicons name="checkmark" size={14} color={Colors.onPrimary} /> : null}
        </View>
        <Text style={styles.termsText}>{t.signupTerms}</Text>
      </TouchableOpacity>
      {errors.terms ? <Text style={styles.termsError}>{errors.terms}</Text> : null}

      <View style={styles.buttonWrapper}>
        <PrimaryButton
          label={t.signupButton}
          onPress={handleSubmit}
          loading={loading}
          languageId={languageId}
        />
      </View>

      <View style={styles.bottomRow}>
        <Text style={styles.bottomText}>{t.signupAlreadyHave} </Text>
        <TouchableOpacity
          onPress={() => navigation.navigate('Login', { languageId })}
          accessibilityRole="link"
        >
          <Text style={styles.linkText}>{t.signupLogin}</Text>
        </TouchableOpacity>
      </View>
    </AuthScreenLayout>
  );
}

const makeStyles = (Colors: ThemeColors) =>
  StyleSheet.create({
  termsRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: 6,
    gap: 10,
  },
  checkbox: {
    width: 22,
    height: 22,
    borderRadius: 6,
    borderWidth: 2,
    borderColor: Colors.border,
    backgroundColor: Colors.inputBg,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 1,
    flexShrink: 0,
  },
  checkboxChecked: {
    backgroundColor: Colors.primary,
    borderColor: Colors.primary,
  },
  termsText: {
    flex: 1,
    fontSize: 13,
    color: Colors.mutedText,
    lineHeight: 19,
  },
  termsError: {
    fontSize: 12,
    color: Colors.error,
    marginBottom: 10,
    marginTop: 2,
  },
  buttonWrapper: {
    marginTop: 14,
    marginBottom: 20,
  },
  bottomRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    flexWrap: 'wrap',
  },
  bottomText: { fontSize: FontSize.body, color: Colors.mutedText },
  linkText: { fontSize: FontSize.body, color: Colors.primary, fontWeight: '700' },
});
