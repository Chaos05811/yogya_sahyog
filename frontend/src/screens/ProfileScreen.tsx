import { Ionicons } from '@expo/vector-icons';
import type { BottomTabScreenProps } from '@react-navigation/bottom-tabs';
import type { CompositeScreenProps } from '@react-navigation/native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useCallback, useState } from 'react';
import {
  Alert,
  KeyboardAvoidingView,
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

import { getHomeCopy } from '../i18n/home';
import { getProfileCopy } from '../i18n/profile';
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
import type { MainTabParamList, RootStackParamList } from '../types';

type Props = CompositeScreenProps<
  BottomTabScreenProps<MainTabParamList, 'ProfileTab'>,
  NativeStackScreenProps<RootStackParamList>
>;

type CasteValue = '' | 'general' | 'obc' | 'sc' | 'st';

const CASTE_OPTIONS: CasteValue[] = ['', 'general', 'obc', 'sc', 'st'];

function casteLabel(copy: ReturnType<typeof getProfileCopy>, value: CasteValue): string {
  if (value === 'general') {
    return copy.casteGeneral;
  }
  if (value === 'obc') {
    return copy.casteObc;
  }
  if (value === 'sc') {
    return copy.casteSc;
  }
  if (value === 'st') {
    return copy.casteSt;
  }
  return copy.casteNone;
}

function formatLand(acres: number | null | undefined, languageId: string): string {
  if (acres == null) {
    return getProfileCopy(languageId).noLand;
  }
  if (languageId === 'hi') {
    return `${acres.toFixed(2)} एकड़`;
  }
  if (languageId === 'gu') {
    return `${acres.toFixed(2)} એકર`;
  }
  return `${acres.toFixed(2)} acres`;
}

function formatGps(lat: number, lng: number): string {
  return `${lat.toFixed(4)}, ${lng.toFixed(4)}`;
}

export function ProfileScreen({ navigation }: Props) {
  const colors = useColors();
  const styles = useThemedStyles(makeStyles);
  const [languageId, setLanguageId] = useState('en');
  const [editing, setEditing] = useState(false);
  const [name, setName] = useState('');
  const [mobile, setMobile] = useState('');
  const [placeName, setPlaceName] = useState('');
  const [landLabel, setLandLabel] = useState('');
  const [gpsLabel, setGpsLabel] = useState('');
  const [draftName, setDraftName] = useState('');
  const [draftMobile, setDraftMobile] = useState('');
  const [draftPlace, setDraftPlace] = useState('');
  const [caste, setCaste] = useState<CasteValue>('');
  const [draftCaste, setDraftCaste] = useState<CasteValue>('');
  const [saving, setSaving] = useState(false);

  const copy = getProfileCopy(languageId);
  const homeCopy = getHomeCopy(languageId);
  const initial = name.trim().charAt(0).toUpperCase() || 'Y';

  const loadProfile = useCallback(async () => {
    const [user, lang, profile] = await Promise.all([
      getCurrentUser(),
      getLanguageId(),
      getFarmerProfile(),
    ]);
    setLanguageId(lang);
    const nextName = profile?.name || user?.name || '';
    const nextMobile = profile?.phone_no || user?.mobile || '';
    const nextPlace =
      farmPlaceLabel(profile) || user?.placeName || profile?.village || '';
    setName(nextName);
    setMobile(nextMobile);
    setPlaceName(nextPlace);
    const nextCaste = (profile?.caste || '') as CasteValue;
    setCaste(
      nextCaste === 'general' || nextCaste === 'obc' || nextCaste === 'sc' || nextCaste === 'st'
        ? nextCaste
        : '',
    );
    setLandLabel(
      formatLand(profile?.area ?? user?.location?.totalAreaAcres ?? null, lang),
    );
    const field = farmCoordinateFromProfile(profile);
    if (field) {
      setGpsLabel(formatGps(field.latitude, field.longitude));
    } else {
      setGpsLabel(getProfileCopy(lang).noGps);
    }
    if (!user && !profile) {
      setLandLabel(getProfileCopy(lang).noLand);
      setGpsLabel(getProfileCopy(lang).noGps);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      let active = true;
      loadProfile().then(() => {
        if (!active) {
          return;
        }
      });
      return () => {
        active = false;
      };
    }, [loadProfile]),
  );

  function startEdit() {
    setDraftName(name);
    setDraftMobile(mobile);
    setDraftPlace(placeName);
    setDraftCaste(caste);
    setEditing(true);
  }

  function cancelEdit() {
    setEditing(false);
  }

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
      setCaste(draftCaste);      setEditing(false);
      await loadProfile();
    } catch (error) {
      const code = error instanceof Error ? error.message : '';
      if (code === 'PHONE_TAKEN') {
        Alert.alert(copy.phoneTaken);
      } else if (code === 'NO_USER') {
        Alert.alert(copy.notSignedIn);
      } else {
        Alert.alert(copy.saveFailed);
      }
    } finally {
      setSaving(false);
    }
  }

  return (
    <View style={styles.screen}>
      <View pointerEvents="none" style={styles.blob} />
      <SafeAreaView style={styles.safe} edges={['top']}>
        <View style={styles.topBar}>
          {navigation.canGoBack() ? (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={homeCopy.close}
              onPress={() => navigation.goBack()}
              style={styles.iconBtn}
            >
              <Ionicons name="chevron-back" size={22} color={colors.primary} />
            </Pressable>
          ) : (
            <View style={styles.iconBtn} />
          )}
          <Text style={styles.topTitle}>{copy.title}</Text>
          {editing ? (
            <View style={styles.iconBtn} />
          ) : (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={copy.edit}
              onPress={startEdit}
              style={styles.iconBtn}
            >
              <Ionicons name="pencil" size={18} color={colors.primary} />
            </Pressable>
          )}
        </View>

        <KeyboardAvoidingView
          style={styles.flex}
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        >
          <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
            <View style={styles.avatar}>
              <Text style={styles.avatarLetter}>{initial}</Text>
            </View>
            <Text style={styles.displayName}>{name || copy.notSignedIn}</Text>

            {editing ? (
              <>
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
                        accessibilityRole="button"
                        accessibilityState={{ selected }}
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
                <Pressable
                  onPress={() => navigation.navigate('Location', { from: 'profile' })}
                  style={styles.mapBtn}
                >
                  <Ionicons name="map-outline" size={18} color={colors.primary} />
                  <Text style={styles.mapBtnText}>{copy.changeLand}</Text>
                </Pressable>
                <View style={styles.editActions}>
                  <Pressable onPress={cancelEdit} style={styles.cancelBtn} disabled={saving}>
                    <Text style={styles.cancelText}>{copy.cancel}</Text>
                  </Pressable>
                  <Pressable onPress={saveEdit} style={styles.saveBtn} disabled={saving}>
                    <Text style={styles.saveText}>{copy.save}</Text>
                  </Pressable>
                </View>
              </>
            ) : (
              <>
                <View style={styles.row}>
                  <Text style={styles.rowLabel}>{copy.name}</Text>
                  <Text style={styles.rowValue}>{name || '—'}</Text>
                </View>
                <View style={styles.row}>
                  <Text style={styles.rowLabel}>{copy.phone}</Text>
                  <Text style={styles.rowValue}>{mobile ? `+91 ${mobile}` : '—'}</Text>
                </View>
                <View style={styles.row}>
                  <Text style={styles.rowLabel}>{copy.village}</Text>
                  <Text style={styles.rowValue}>{placeName || copy.noVillage}</Text>
                </View>
                <View style={styles.row}>
                  <Text style={styles.rowLabel}>{copy.caste}</Text>
                  <Text style={styles.rowValue}>{casteLabel(copy, caste)}</Text>
                </View>
                <View style={styles.row}>
                  <Text style={styles.rowLabel}>{copy.land}</Text>
                  <Text style={styles.rowValue}>{landLabel}</Text>
                </View>
                <View style={styles.row}>
                  <Text style={styles.rowLabel}>{copy.gps}</Text>
                  <Text style={styles.rowValue}>{gpsLabel}</Text>
                </View>
                <Pressable
                  onPress={() => navigation.navigate('Location', { from: 'profile' })}
                  style={styles.mapBtn}
                >
                  <Ionicons name="map-outline" size={18} color={colors.primary} />
                  <Text style={styles.mapBtnText}>{copy.changeLand}</Text>
                </Pressable>
              </>
            )}
          </ScrollView>
        </KeyboardAvoidingView>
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
    flex: {
      flex: 1,
    },
    topBar: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      paddingHorizontal: spacing.screen,
      paddingVertical: spacing.sm,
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
    topTitle: {
      color: colors.primary,
      fontFamily: fonts.semibold,
      fontSize: 16,
    },
    content: {
      paddingHorizontal: spacing.screen,
      paddingBottom: spacing.xxl,
    },
    avatar: {
      width: 72,
      height: 72,
      borderRadius: 36,
      backgroundColor: colors.primary,
      alignItems: 'center',
      justifyContent: 'center',
      alignSelf: 'center',
      marginTop: spacing.sm,
      marginBottom: spacing.md,
    },
    avatarLetter: {
      color: colors.onPrimary,
      fontFamily: fonts.bold,
      fontSize: 28,
    },
    displayName: {
      color: colors.text,
      fontFamily: fonts.serif,
      fontSize: 26,
      textAlign: 'center',
      marginBottom: spacing.lg,
    },
    row: {
      backgroundColor: colors.surface,
      borderWidth: 1,
      borderColor: colors.border,
      borderRadius: 16,
      paddingHorizontal: spacing.card,
      paddingVertical: spacing.md,
      marginBottom: spacing.sm,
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
    casteRow: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      gap: 8,
    },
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
    input: {
      backgroundColor: colors.surface,
      borderWidth: 1,
      borderColor: colors.border,
      borderRadius: 14,
      minHeight: 50,
      paddingHorizontal: spacing.md,
      color: colors.text,
      fontFamily: fonts.body,
      fontSize: 16,
    },
    mapBtn: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 8,
      marginTop: spacing.lg,
      minHeight: 48,
    },
    mapBtnText: {
      color: colors.primary,
      fontFamily: fonts.semibold,
      fontSize: 15,
    },
    editActions: {
      flexDirection: 'row',
      gap: spacing.md,
      marginTop: spacing.lg,
    },
    cancelBtn: {
      flex: 1,
      minHeight: 50,
      borderRadius: 14,
      borderWidth: 1,
      borderColor: colors.border,
      alignItems: 'center',
      justifyContent: 'center',
    },
    cancelText: {
      color: colors.text,
      fontFamily: fonts.semibold,
      fontSize: 15,
    },
    saveBtn: {
      flex: 1,
      minHeight: 50,
      borderRadius: 14,
      backgroundColor: colors.primary,
      alignItems: 'center',
      justifyContent: 'center',
    },
    saveText: {
      color: colors.onPrimary,
      fontFamily: fonts.bold,
      fontSize: 15,
    },
  });
