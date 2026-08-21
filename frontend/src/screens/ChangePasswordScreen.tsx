import { Ionicons } from '@expo/vector-icons';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useEffect, useState } from 'react';
import {
  Alert,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { KeyboardAvoidScreen } from '../components/KeyboardAvoidScreen';
import { getProfileHubCopy } from '../i18n/profileHub';
import { changePasswordWithCurrent } from '../services/firebaseAuth';
import { getLanguageId } from '../services/userStore';
import type { ThemeColors } from '../theme/colors';
import { useColors, useThemedStyles } from '../theme/ThemeProvider';
import { fonts } from '../theme/typography';
import { spacing } from '../theme/spacing';
import type { ProfileStackParamList } from '../types';

type Props = NativeStackScreenProps<ProfileStackParamList, 'ChangePassword'>;

export function ChangePasswordScreen({ navigation }: Props) {
  const colors = useColors();
  const styles = useThemedStyles(makeStyles);
  const [languageId, setLanguageId] = useState('en');
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [saving, setSaving] = useState(false);
  const hub = getProfileHubCopy(languageId);

  useEffect(() => {
    getLanguageId().then(setLanguageId);
  }, []);

  async function onConfirm() {
    if (newPassword.length < 8) {
      Alert.alert(hub.passwordShort);
      return;
    }
    if (newPassword !== confirmPassword) {
      Alert.alert(hub.passwordMismatch);
      return;
    }
    setSaving(true);
    try {
      await changePasswordWithCurrent({ currentPassword, newPassword });
      Alert.alert(hub.passwordChanged);
      navigation.goBack();
    } catch (error) {
      const code = error instanceof Error ? error.message : '';
      if (code === 'WRONG_PASSWORD') Alert.alert(hub.passwordWrong);
      else if (code === 'WEAK_PASSWORD') Alert.alert(hub.passwordShort);
      else if (code === 'NO_USER') Alert.alert(hub.passwordFailed);
      else Alert.alert(hub.passwordFailed);
    } finally {
      setSaving(false);
    }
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
          <Text style={styles.topTitle}>{hub.passwordTitle}</Text>
          <View style={styles.sideSpacer} />
        </View>

        <KeyboardAvoidScreen style={styles.flex}>
          <ScrollView
            contentContainerStyle={styles.content}
            keyboardShouldPersistTaps="handled"
            keyboardDismissMode={Platform.OS === 'ios' ? 'interactive' : 'on-drag'}
            showsVerticalScrollIndicator={false}
          >
            <View style={styles.centerBlock}>
              <Text style={styles.label}>{hub.currentPassword}</Text>
              <TextInput
                value={currentPassword}
                onChangeText={setCurrentPassword}
                style={styles.input}
                secureTextEntry
                placeholder={hub.currentPassword}
                placeholderTextColor={colors.textMuted}
              />
              <Text style={styles.label}>{hub.newPassword}</Text>
              <TextInput
                value={newPassword}
                onChangeText={setNewPassword}
                style={styles.input}
                secureTextEntry
                placeholder={hub.newPassword}
                placeholderTextColor={colors.textMuted}
              />
              <Text style={styles.label}>{hub.confirmPassword}</Text>
              <TextInput
                value={confirmPassword}
                onChangeText={setConfirmPassword}
                style={styles.input}
                secureTextEntry
                placeholder={hub.confirmPassword}
                placeholderTextColor={colors.textMuted}
              />
              <Pressable
                onPress={onConfirm}
                disabled={saving}
                style={[styles.confirmBtn, saving && styles.confirmBtnDisabled]}
              >
                <Text style={styles.confirmText}>{hub.passwordConfirm}</Text>
              </Pressable>
            </View>
          </ScrollView>
        </KeyboardAvoidScreen>
      </SafeAreaView>
    </View>
  );
}

const makeStyles = (colors: ThemeColors) =>
  StyleSheet.create({
    screen: { flex: 1, backgroundColor: colors.background },
    safe: { flex: 1 },
    flex: { flex: 1 },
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
      flexGrow: 1,
      justifyContent: 'center',
      paddingHorizontal: spacing.screen,
      paddingBottom: spacing.xxl,
    },
    centerBlock: {
      width: '100%',
      maxWidth: 420,
      alignSelf: 'center',
    },
    label: {
      color: colors.secondary,
      fontFamily: fonts.semibold,
      fontSize: 13,
      marginBottom: 6,
      marginTop: spacing.md,
    },
    input: {
      backgroundColor: colors.surface,
      borderWidth: 1,
      borderColor: colors.border,
      borderRadius: 14,
      minHeight: 52,
      paddingHorizontal: spacing.md,
      color: colors.text,
      fontFamily: fonts.body,
      fontSize: 16,
    },
    confirmBtn: {
      marginTop: spacing.xl,
      minHeight: 54,
      borderRadius: 14,
      backgroundColor: colors.primary,
      alignItems: 'center',
      justifyContent: 'center',
      paddingHorizontal: 24,
      paddingVertical: 16,
    },
    confirmBtnDisabled: { opacity: 0.7 },
    confirmText: {
      color: colors.onPrimary,
      fontFamily: fonts.bold,
      fontSize: 16,
    },
  });
