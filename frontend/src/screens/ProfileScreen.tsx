import { Ionicons } from '@expo/vector-icons';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import type { ReactNode } from 'react';
import { useCallback, useState } from 'react';
import { Alert, Pressable, ScrollView, StyleSheet, Switch, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect } from '@react-navigation/native';

import { getProfileCopy } from '../i18n/profile';
import { getProfileHubCopy } from '../i18n/profileHub';
import { resetToLogin } from '../navigation';
import {
  farmPlaceLabel,
  getFarmerProfile,
} from '../services/farmerProfile';
import { logoutSession } from '../services/firebaseAuth';
import { getCurrentUser, getLanguageId } from '../services/userStore';
import type { ThemeColors } from '../theme/colors';
import { useColors, useTheme, useThemedStyles } from '../theme/ThemeProvider';
import { fonts } from '../theme/typography';
import { spacing } from '../theme/spacing';
import type { ProfileStackParamList } from '../types';

type Props = NativeStackScreenProps<ProfileStackParamList, 'ProfileHub'>;

function MenuRow({
  label,
  onPress,
  danger,
  right,
}: {
  label: string;
  onPress?: () => void;
  danger?: boolean;
  right?: ReactNode;
}) {
  const colors = useColors();
  const styles = useThemedStyles(makeStyles);
  const body = (
    <>
      <Text style={[styles.rowLabel, danger && styles.rowLabelDanger]}>{label}</Text>
      {right ?? <Ionicons name="chevron-forward" size={20} color={colors.primary} />}
    </>
  );

  if (!onPress) {
    return <View style={styles.menuRow}>{body}</View>;
  }

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      style={({ pressed }) => [styles.menuRow, pressed && styles.menuRowPressed]}
    >
      {body}
    </Pressable>
  );
}

export function ProfileScreen({ navigation }: Props) {
  const colors = useColors();
  const { isDark, toggleScheme } = useTheme();
  const styles = useThemedStyles(makeStyles);
  const [languageId, setLanguageId] = useState('en');
  const [name, setName] = useState('');
  const [mobile, setMobile] = useState('');
  const [placeName, setPlaceName] = useState('');

  const copy = getProfileCopy(languageId);
  const hub = getProfileHubCopy(languageId);
  const initial = name.trim().charAt(0).toUpperCase() || 'Y';

  const loadProfile = useCallback(async () => {
    const [user, lang, profile] = await Promise.all([
      getCurrentUser(),
      getLanguageId(),
      getFarmerProfile(),
    ]);
    setLanguageId(lang);
    setName(profile?.name || user?.name || '');
    setMobile(profile?.phone_no || user?.mobile || '');
    setPlaceName(farmPlaceLabel(profile) || user?.placeName || profile?.village || '');
  }, []);

  useFocusEffect(
    useCallback(() => {
      loadProfile();
    }, [loadProfile]),
  );

  function confirmLogout() {
    Alert.alert(hub.logoutTitle, hub.logoutBody, [
      { text: hub.cancel, style: 'cancel' },
      {
        text: hub.logout,
        style: 'destructive',
        onPress: async () => {
          await logoutSession();
          resetToLogin(languageId);
        },
      },
    ]);
  }

  return (
    <View style={styles.screen}>
      <View pointerEvents="none" style={styles.blob} />
      <SafeAreaView style={styles.safe} edges={['top']}>
        <ScrollView
          contentContainerStyle={styles.content}
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.profileCard}>
            <View style={styles.avatar}>
              <Text style={styles.avatarLetter}>{initial}</Text>
            </View>
            <View style={styles.profileText}>
              <Text style={styles.displayName} numberOfLines={1}>
                {name || copy.notSignedIn}
              </Text>
              {mobile ? (
                <Text style={styles.meta} numberOfLines={1}>
                  +91 {mobile}
                </Text>
              ) : null}
              <Text style={styles.meta} numberOfLines={2}>
                {placeName || copy.noVillage}
              </Text>
            </View>
          </View>

          <View style={styles.sectionGap} />

          <View style={styles.group}>
            <MenuRow label={hub.editProfile} onPress={() => navigation.navigate('EditProfile')} />
            <MenuRow
              label={hub.changeTheme}
              right={
                <View style={styles.themeRight}>
                  <Text style={styles.themeHint}>{isDark ? hub.darkTheme : hub.lightTheme}</Text>
                  <Switch
                    value={isDark}
                    onValueChange={toggleScheme}
                    trackColor={{ false: colors.border, true: colors.primary }}
                    thumbColor={isDark ? colors.onPrimary : colors.surface}
                    accessibilityLabel={hub.changeTheme}
                  />
                </View>
              }
            />
            <MenuRow
              label={hub.changeLanguage}
              onPress={() => navigation.navigate('ChangeLanguage')}
            />
            <MenuRow
              label={hub.changePassword}
              onPress={() => navigation.navigate('ChangePassword')}
            />
          </View>

          <View style={styles.sectionGap} />

          <View style={styles.group}>
            <MenuRow
              label={hub.enrolledSchemes}
              onPress={() => navigation.navigate('EnrolledSchemes')}
            />
            <MenuRow label={hub.farmBudget} onPress={() => navigation.navigate('FarmBudget')} />
          </View>

          <View style={styles.sectionGap} />

          <View style={styles.group}>
            <MenuRow label={hub.feedback} onPress={() => navigation.navigate('Feedback')} />
            <MenuRow label={hub.logout} onPress={confirmLogout} danger />
          </View>
        </ScrollView>
      </SafeAreaView>
    </View>
  );
}

const makeStyles = (colors: ThemeColors) =>
  StyleSheet.create({
    screen: {
      flex: 1,
      backgroundColor: colors.background,
    },
    blob: {
      position: 'absolute',
      top: -40,
      right: -50,
      width: 160,
      height: 160,
      borderRadius: 80,
      backgroundColor: colors.lightGreen,
      opacity: 0.5,
    },
    safe: {
      flex: 1,
    },
    content: {
      paddingHorizontal: spacing.screen,
      paddingTop: spacing.xl + 12,
      paddingBottom: spacing.xxl + 40,
    },
    profileCard: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: spacing.md,
      backgroundColor: colors.surface,
      borderWidth: 1,
      borderColor: colors.border,
      borderRadius: 18,
      paddingVertical: spacing.card,
      paddingHorizontal: spacing.card,
    },
    avatar: {
      width: 60,
      height: 60,
      borderRadius: 30,
      backgroundColor: colors.primary,
      alignItems: 'center',
      justifyContent: 'center',
    },
    avatarLetter: {
      color: colors.onPrimary,
      fontFamily: fonts.bold,
      fontSize: 24,
    },
    profileText: {
      flex: 1,
      minWidth: 0,
    },
    displayName: {
      color: colors.text,
      fontFamily: fonts.serif,
      fontSize: 22,
      lineHeight: 28,
      marginBottom: 4,
    },
    meta: {
      color: colors.textMuted,
      fontFamily: fonts.medium,
      fontSize: 14,
      lineHeight: 20,
    },
    sectionGap: {
      height: spacing.lg + 6,
    },
    group: {
      backgroundColor: colors.surface,
      borderWidth: 1,
      borderColor: colors.border,
      borderRadius: 18,
      overflow: 'hidden',
    },
    menuRow: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      minHeight: 58,
      paddingHorizontal: spacing.card,
      paddingVertical: 14,
      borderBottomWidth: StyleSheet.hairlineWidth,
      borderBottomColor: colors.border,
      gap: spacing.md,
    },
    menuRowPressed: {
      backgroundColor: colors.paleSage,
    },
    rowLabel: {
      flex: 1,
      color: colors.text,
      fontFamily: fonts.medium,
      fontSize: 16,
      lineHeight: 22,
    },
    rowLabelDanger: {
      color: colors.error,
      fontFamily: fonts.semibold,
    },
    themeRight: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 10,
    },
    themeHint: {
      color: colors.textMuted,
      fontFamily: fonts.medium,
      fontSize: 14,
    },
  });
