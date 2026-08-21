import { Ionicons } from '@expo/vector-icons';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useCallback, useState } from 'react';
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
import { useFocusEffect } from '@react-navigation/native';

import { KeyboardAvoidScreen } from '../components/KeyboardAvoidScreen';
import { getProfileCopy } from '../i18n/profile';
import { getProfileHubCopy } from '../i18n/profileHub';
import { navigationRef } from '../navigation';
import {
  farmCoordinateFromProfile,
  farmPlaceLabel,
  getFarmerProfile,
  updateFarmerProfile,
} from '../services/farmerProfile';
import { getCurrentUser, getLanguageId } from '../services/userStore';
import type { ThemeColors } from '../theme/colors';
import { useColors, useThemedStyles } from '../theme/ThemeProvider';
import { fonts } from '../theme/typography';
import { spacing } from '../theme/spacing';
import type { ProfileStackParamList } from '../types';

type Props = NativeStackScreenProps<ProfileStackParamList, 'EditProfile'>;
type CasteValue = '' | 'general' | 'obc' | 'sc' | 'st';
const CASTE_OPTIONS: CasteValue[] = ['', 'general', 'obc', 'sc', 'st'];

function casteLabel(copy: ReturnType<typeof getProfileCopy>, value: CasteValue): string {
  if (value === 'general') return copy.casteGeneral;
  if (value === 'obc') return copy.casteObc;
  if (value === 'sc') return copy.casteSc;
  if (value === 'st') return copy.casteSt;
  return copy.casteNone;
}

function formatLand(acres: number | null | undefined, languageId: string): string {
  if (acres == null) return getProfileCopy(languageId).noLand;
  if (languageId === 'hi') return `${acres.toFixed(2)} एकड़`;
  if (languageId === 'gu') return `${acres.toFixed(2)} એકર`;
  return `${acres.toFixed(2)} acres`;
}

function formatGps(lat: number, lng: number): string {
  return `${lat.toFixed(4)}, ${lng.toFixed(4)}`;
}

export function EditProfileScreen({ navigation }: Props) {
  const colors = useColors();
  const styles = useThemedStyles(makeStyles);
  const [languageId, setLanguageId] = useState('en');
  const [draftName, setDraftName] = useState('');
  const [draftMobile, setDraftMobile] = useState('');
  const [draftPlace, setDraftPlace] = useState('');
  const [draftCaste, setDraftCaste] = useState<CasteValue>('');
  const [landLabel, setLandLabel] = useState('');
  const [gpsLabel, setGpsLabel] = useState('');
  const [saving, setSaving] = useState(false);

  const copy = getProfileCopy(languageId);
  const hub = getProfileHubCopy(languageId);

  const loadProfile = useCallback(async () => {
    const [user, lang, profile] = await Promise.all([
      getCurrentUser(),
      getLanguageId(),
      getFarmerProfile(),
    ]);
    setLanguageId(lang);
    setDraftName(profile?.name || user?.name || '');
    setDraftMobile(profile?.phone_no || user?.mobile || '');
    setDraftPlace(farmPlaceLabel(profile) || user?.placeName || profile?.village || '');
    const nextCaste = (profile?.caste || '') as CasteValue;
    setDraftCaste(
      nextCaste === 'general' || nextCaste === 'obc' || nextCaste === 'sc' || nextCaste === 'st'
        ? nextCaste
        : '',
    );
    setLandLabel(formatLand(profile?.area ?? user?.location?.totalAreaAcres ?? null, lang));
    const field = farmCoordinateFromProfile(profile);
    setGpsLabel(field ? formatGps(field.latitude, field.longitude) : getProfileCopy(lang).noGps);
  }, []);

  useFocusEffect(
    useCallback(() => {
      loadProfile();
    }, [loadProfile]),
  );

  async function saveEdit() {
    const nextName = draftName.trim();
    const nextMobile = draftMobile.replace(/\D/g, '').slice(0, 10);
    if (!nextName) {
      Alert.alert(copy.nameRequired);
      return;
    }
    if (nextMobile.length !== 10) {
      Alert.alert(copy.phoneInvalid);
      return;
    }
    setSaving(true);
    try {
      await updateFarmerProfile({
        name: nextName,
        phone_no: nextMobile,
        village: draftPlace.trim(),
        caste: draftCaste,
      });
      navigation.goBack();
    } catch (error) {
      const code = error instanceof Error ? error.message : '';
      if (code === 'PHONE_TAKEN') Alert.alert(copy.phoneTaken);
      else if (code === 'NO_USER') Alert.alert(copy.notSignedIn);
      else Alert.alert(copy.saveFailed);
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
          <Text style={styles.topTitle}>{hub.editProfile}</Text>
          <View style={styles.sideSpacer} />
        </View>

        <KeyboardAvoidScreen style={styles.flex}>
          <ScrollView
            contentContainerStyle={styles.content}
            keyboardShouldPersistTaps="handled"
            keyboardDismissMode={Platform.OS === 'ios' ? 'interactive' : 'on-drag'}
            showsVerticalScrollIndicator={false}
          >
            <Text style={styles.label}>{copy.name}</Text>
            <TextInput
              value={draftName}
              onChangeText={setDraftName}
              style={styles.input}
              placeholder={copy.name}
              placeholderTextColor={colors.textMuted}
            />
            <Text style={styles.label}>{copy.phone}</Text>
            <TextInput
              value={draftMobile}
              onChangeText={(value) => setDraftMobile(value.replace(/\D/g, '').slice(0, 10))}
              style={styles.input}
              keyboardType="number-pad"
              maxLength={10}
              placeholder="98XXXXXXXX"
              placeholderTextColor={colors.textMuted}
            />
            <Text style={styles.label}>{copy.village}</Text>
            <TextInput
              value={draftPlace}
              onChangeText={setDraftPlace}
              style={styles.input}
              placeholder={copy.village}
              placeholderTextColor={colors.textMuted}
            />
            <Text style={styles.label}>{copy.caste}</Text>
            <Text style={styles.hint}>{copy.casteHint}</Text>
            <View style={styles.casteRow}>
              {CASTE_OPTIONS.map((option) => {
                const selected = draftCaste === option;
                return (
                  <Pressable
                    key={option || 'none'}
                    onPress={() => setDraftCaste(option)}
                    style={[styles.casteChip, selected && styles.casteChipSelected]}
                  >
                    <Text style={[styles.casteChipText, selected && styles.casteChipTextSelected]}>
                      {casteLabel(copy, option)}
                    </Text>
                  </Pressable>
                );
              })}
            </View>

            <View style={styles.infoRow}>
              <Text style={styles.rowLabel}>{copy.land}</Text>
              <Text style={styles.rowValue}>{landLabel}</Text>
            </View>
            <View style={styles.infoRow}>
              <Text style={styles.rowLabel}>{copy.gps}</Text>
              <Text style={styles.rowValue}>{gpsLabel}</Text>
            </View>

            <Pressable
              onPress={() => {
                if (navigationRef.isReady()) {
                  navigationRef.navigate('Location', { from: 'profile' });
                }
              }}
              style={styles.mapBtn}
            >
              <Ionicons name="map-outline" size={18} color={colors.primary} />
              <Text style={styles.mapBtnText}>{copy.changeLand}</Text>
            </Pressable>

            <View style={styles.actions}>
              <Pressable onPress={() => navigation.goBack()} style={styles.cancelBtn} disabled={saving}>
                <Text style={styles.cancelText}>{copy.cancel}</Text>
              </Pressable>
              <Pressable onPress={saveEdit} style={styles.saveBtn} disabled={saving}>
                <Text style={styles.saveText}>{copy.save}</Text>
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
      paddingHorizontal: spacing.screen,
      paddingTop: spacing.md,
      paddingBottom: spacing.xxl,
    },
    label: {
      color: colors.secondary,
      fontFamily: fonts.semibold,
      fontSize: 13,
      marginBottom: 6,
      marginTop: spacing.sm,
    },
    hint: {
      color: colors.textMuted,
      fontFamily: fonts.body,
      fontSize: 12,
      lineHeight: 17,
      marginBottom: 8,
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
    casteRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
    casteChip: {
      minHeight: 36,
      paddingHorizontal: 12,
      borderRadius: 12,
      borderWidth: 1,
      borderColor: colors.border,
      backgroundColor: colors.surface,
      alignItems: 'center',
      justifyContent: 'center',
    },
    casteChipSelected: {
      backgroundColor: colors.paleSage,
      borderColor: colors.primary,
    },
    casteChipText: {
      color: colors.textMuted,
      fontFamily: fonts.medium,
      fontSize: 13,
    },
    casteChipTextSelected: {
      color: colors.primary,
      fontFamily: fonts.semibold,
    },
    infoRow: {
      backgroundColor: colors.surface,
      borderWidth: 1,
      borderColor: colors.border,
      borderRadius: 16,
      paddingHorizontal: spacing.card,
      paddingVertical: spacing.md,
      marginTop: spacing.md,
    },
    rowLabel: {
      color: colors.secondary,
      fontFamily: fonts.semibold,
      fontSize: 12,
      marginBottom: 4,
    },
    rowValue: {
      color: colors.text,
      fontFamily: fonts.medium,
      fontSize: 16,
    },
    mapBtn: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 8,
      marginTop: spacing.lg,
      minHeight: 48,
      paddingHorizontal: 4,
    },
    mapBtnText: {
      color: colors.primary,
      fontFamily: fonts.semibold,
      fontSize: 15,
    },
    actions: {
      flexDirection: 'row',
      gap: spacing.md,
      marginTop: spacing.lg,
    },
    cancelBtn: {
      flex: 1,
      minHeight: 52,
      borderRadius: 14,
      borderWidth: 1,
      borderColor: colors.border,
      alignItems: 'center',
      justifyContent: 'center',
      paddingHorizontal: spacing.md,
    },
    cancelText: {
      color: colors.text,
      fontFamily: fonts.semibold,
      fontSize: 15,
    },
    saveBtn: {
      flex: 1,
      minHeight: 52,
      borderRadius: 14,
      backgroundColor: colors.primary,
      alignItems: 'center',
      justifyContent: 'center',
      paddingHorizontal: spacing.md,
    },
    saveText: {
      color: colors.onPrimary,
      fontFamily: fonts.bold,
      fontSize: 15,
    },
  });
