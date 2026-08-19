import { useState } from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';

import AuthScreenLayout from '../auth/components/AuthScreenLayout';
import FormInput from '../auth/components/FormInput';
import PasswordInput from '../auth/components/PasswordInput';
import PrimaryButton from '../auth/components/PrimaryButton';
import { getTranslations } from '../auth/data/auth-translations';
import { FontSize } from '../auth/constants/theme';
import { useColors, useThemedStyles } from '../theme/ThemeProvider';
import type { ThemeColors } from '../theme/colors';
import { loginWithMobile } from '../services/firebaseAuth';
import { resetToLocation, resetToMain } from '../navigation';
import { hasFinishedLocationSetup } from '../services/userStore';
import type { RootStackParamList } from '../types';

type Props = NativeStackScreenProps<RootStackParamList, 'Login'>;

export function LoginScreen({ navigation, route }: Props) {
  const Colors = useColors();
  const styles = useThemedStyles(makeStyles);
  const languageId = route.params?.languageId ?? 'en';
  const t = getTranslations(languageId);

  const [mobile, setMobile] = useState('');
  const [password, setPassword] = useState('');
  const [mobileError, setMobileError] = useState('');
  const [passwordError, setPasswordError] = useState('');
  const [loading, setLoading] = useState(false);

  function validate(): boolean {
    let valid = true;

    if (!mobile.trim()) {
      setMobileError(t.errorMobileRequired);
      valid = false;
    } else if (mobile.length !== 10 || !/^\d{10}$/.test(mobile)) {
      setMobileError(t.errorMobileInvalid);
      valid = false;
    } else {
      setMobileError('');
    }

    if (!password) {
      setPasswordError(t.errorPasswordRequired);
      valid = false;
    } else if (password.length < 8) {
      setPasswordError(t.errorPasswordShort);
      valid = false;
    } else {
      setPasswordError('');
    }

    return valid;
  }

  async function handleLogin() {
    if (!validate()) {
      return;
    }

    setLoading(true);
    try {
      const user = await loginWithMobile(mobile, password, languageId);
      if (hasFinishedLocationSetup(user)) {
        resetToMain();
      } else {
        resetToLocation();
      }
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Login failed.';
      setPasswordError(message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <AuthScreenLayout languageId={languageId} heading={t.loginHeading} description={t.loginDescription}>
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
        returnKeyType="next"
        languageId={languageId}
      />

      <PasswordInput
        label={t.password}
        value={password}
        onChangeText={(value) => {
          setPassword(value);
          if (passwordError) setPasswordError('');
        }}
        error={passwordError}
        languageId={languageId}
      />

      <TouchableOpacity
        style={styles.forgotRow}
        onPress={() => navigation.navigate('ForgotPassword', { languageId })}
        accessibilityRole="link"
      >
        <Text style={styles.forgotText}>{t.loginForgotPassword}</Text>
      </TouchableOpacity>

      <View style={styles.buttonWrapper}>
        <PrimaryButton label={t.loginButton} onPress={handleLogin} loading={loading} languageId={languageId} />
      </View>

      <View style={styles.bottomRow}>
        <Text style={styles.bottomText}>{t.loginNewUser} </Text>
        <TouchableOpacity
          onPress={() => navigation.navigate('SignUp', { languageId })}
          accessibilityRole="link"
        >
          <Text style={styles.linkText}>{t.loginCreateAccount}</Text>
        </TouchableOpacity>
      </View>
    </AuthScreenLayout>
  );
}

const makeStyles = (Colors: ThemeColors) =>
  StyleSheet.create({
  forgotRow: {
    alignSelf: 'flex-end',
    marginBottom: 20,
    marginTop: 2,
  },
  forgotText: {
    fontSize: FontSize.inputLabel,
    color: Colors.primary,
    fontWeight: '600',
  },
  buttonWrapper: {
    marginBottom: 20,
  },
  bottomRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    flexWrap: 'wrap',
  },
  bottomText: {
    fontSize: FontSize.body,
    color: Colors.mutedText,
  },
  linkText: {
    fontSize: FontSize.body,
    color: Colors.primary,
    fontWeight: '700',
  },
});
