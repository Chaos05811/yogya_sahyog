import { useState } from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { Ionicons } from '@expo/vector-icons';

import AuthScreenLayout from '../auth/components/AuthScreenLayout';
import FormInput from '../auth/components/FormInput';
import PrimaryButton from '../auth/components/PrimaryButton';
import { getTranslations } from '../auth/data/auth-translations';
import { FontSize } from '../auth/constants/theme';
import { useColors, useThemedStyles } from '../theme/ThemeProvider';
import type { ThemeColors } from '../theme/colors';
import type { RootStackParamList } from '../types';

type Props = NativeStackScreenProps<RootStackParamList, 'ForgotPassword'>;

export function ForgotPasswordScreen({ navigation, route }: Props) {
  const Colors = useColors();
  const styles = useThemedStyles(makeStyles);
  const languageId = route.params?.languageId ?? 'en';
  const t = getTranslations(languageId);

  const [mobile, setMobile] = useState('');
  const [mobileError, setMobileError] = useState('');
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);

  function handleReturnToLogin() {
    navigation.navigate('Login', { languageId });
  }

  function validate(): boolean {
    if (!mobile.trim()) {
      setMobileError(t.errorMobileRequired);
      return false;
    }
    if (mobile.length !== 10 || !/^\d{10}$/.test(mobile)) {
      setMobileError(t.errorMobileInvalid);
      return false;
    }
    setMobileError('');
    return true;
  }

  function handleSubmit() {
    if (!validate()) {
      return;
    }
    setLoading(true);
    setTimeout(() => {
      setLoading(false);
      setSuccess(true);
    }, 800);
  }

  if (success) {
    return (
      <AuthScreenLayout
        languageId={languageId}
        heading={t.forgotHeading}
        description=""
        showBackButton
        onBack={handleReturnToLogin}
      >
        <View style={styles.successCard}>
          <View style={styles.successIconRing}>
            <Ionicons name="mail-outline" size={30} color={Colors.primary} />
          </View>
          <Text style={styles.successTitle}>{t.forgotSuccessTitle}</Text>
          <Text style={styles.successMessage}>{t.forgotSuccessMessage}</Text>
          <View style={{ marginTop: 28 }}>
            <PrimaryButton
              label={t.forgotReturnLogin}
              onPress={handleReturnToLogin}
              languageId={languageId}
            />
          </View>
        </View>
      </AuthScreenLayout>
    );
  }

  return (
    <AuthScreenLayout
      languageId={languageId}
      heading={t.forgotHeading}
      description={t.forgotDescription}
      showBackButton
    >
      <FormInput
        label={t.mobileNumber}
        value={mobile}
        onChangeText={(value) => {
          setMobile(value.replace(/\D/g, '').slice(0, 10));
          if (mobileError) setMobileError('');
        }}
        prefix="+91"
        keyboardType="number-pad"
        maxLength={10}
        placeholder={t.mobileHint}
        error={mobileError}
        returnKeyType="done"
        languageId={languageId}
      />

      <View style={styles.buttonWrapper}>
        <PrimaryButton
          label={t.forgotButton}
          onPress={handleSubmit}
          loading={loading}
          languageId={languageId}
        />
      </View>

      <TouchableOpacity
        style={styles.backLinkRow}
        onPress={handleReturnToLogin}
        accessibilityRole="link"
      >
        <Ionicons name="arrow-back-outline" size={14} color={Colors.primary} />
        <Text style={styles.backLinkText}>{t.forgotBackToLogin}</Text>
      </TouchableOpacity>
    </AuthScreenLayout>
  );
}

const makeStyles = (Colors: ThemeColors) =>
  StyleSheet.create({
  buttonWrapper: {
    marginTop: 6,
    marginBottom: 20,
  },
  backLinkRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    paddingVertical: 4,
  },
  backLinkText: {
    fontSize: FontSize.body,
    color: Colors.primary,
    fontWeight: '600',
  },
  successCard: {
    alignItems: 'center',
    paddingVertical: 12,
  },
  successIconRing: {
    width: 72,
    height: 72,
    borderRadius: 36,
    borderWidth: 2,
    borderColor: Colors.primary,
    backgroundColor: Colors.paleSage,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 20,
  },
  successTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: Colors.primary,
    textAlign: 'center',
    marginBottom: 12,
    lineHeight: 26,
  },
  successMessage: {
    fontSize: FontSize.body,
    color: Colors.mutedText,
    textAlign: 'center',
    lineHeight: 22,
    paddingHorizontal: 4,
  },
});
