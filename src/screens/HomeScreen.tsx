import { Ionicons } from '@expo/vector-icons';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useCallback, useState } from 'react';
import {
  Alert,
  Image,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  View,
  useWindowDimensions,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { useFocusEffect } from '@react-navigation/native';
import * as ImagePicker from 'expo-image-picker';

import { WeatherCard } from '../components/WeatherCard';
import { PLACEHOLDER_USER_NAME } from '../constants/app';
import { LANGUAGES } from '../auth/constants/languages';
import { getHomeCopy } from '../i18n/home';
import { coordFromLandSelection, getSavedLandSelection } from '../services/savedLocation';
import { getCurrentUser, getLanguageId, saveLanguageId } from '../services/userStore';
import { fetchWeather } from '../services/weather';
import { spacing } from '../theme/spacing';
import { useColors, useTheme, useThemedStyles } from '../theme/ThemeProvider';
import type { ThemeColors } from '../theme/colors';
import { fonts } from '../theme/typography';
import type { RootStackParamList, WeatherSnapshot } from '../types';

type Props = NativeStackScreenProps<RootStackParamList, 'Home'>;

export function HomeScreen({ navigation }: Props) {
  const insets = useSafeAreaInsets();
  const { width: windowWidth } = useWindowDimensions();
  const tileWidth = (windowWidth - spacing.screen * 2 - spacing.md) / 2;
  const colors = useColors();
  const { isDark, toggleScheme } = useTheme();
  const styles = useThemedStyles(makeStyles);
  const [userName, setUserName] = useState(PLACEHOLDER_USER_NAME);
  const [languageId, setLanguageId] = useState('en');
  const [menuOpen, setMenuOpen] = useState(false);
  const [weather, setWeather] = useState<WeatherSnapshot | null>(null);
  const [previewUri, setPreviewUri] = useState<string | null>(null);
  const initial = userName.trim().charAt(0).toUpperCase() || 'Y';
  const copy = getHomeCopy(languageId);
  const isIndic = languageId === 'hi' || languageId === 'gu';

  useFocusEffect(
    useCallback(() => {
      let active = true;

      async function loadHome() {
        const savedLand = await getSavedLandSelection();
        const coord = coordFromLandSelection(savedLand);
        const [nextWeather, user, lang] = await Promise.all([
          fetchWeather(coord),
          getCurrentUser(),
          getLanguageId(),
        ]);
        if (active) {
          setWeather(nextWeather);
          setLanguageId(lang);
          if (user?.name) {
            setUserName(user.name);
          }
        }
      }

      loadHome();
      return () => {
        active = false;
      };
    }, []),
  );

  async function openCamera() {
    try {
      const permission = await ImagePicker.requestCameraPermissionsAsync();
      if (!permission.granted) {
        Alert.alert(copy.cameraDeniedTitle, copy.cameraDeniedBody);
        return;
      }

      const result = await ImagePicker.launchCameraAsync({
        mediaTypes: ['images'],
        allowsEditing: true,
        quality: 0.8,
      });

      if (!result.canceled && result.assets?.[0]?.uri) {
        setPreviewUri(result.assets[0].uri);
      }
    } catch {
      Alert.alert(copy.cameraError);
    }
  }

  function sendPhotoToAskAI() {
    if (!previewUri) {
      return;
    }
    const imageUri = previewUri;
    setPreviewUri(null);
    navigation.navigate('AskAI', {
      intent: 'diagnose',
      imageUri,
      prompt: copy.diagnoseMessage,
    });
  }

  const quickActions: Array<{
    key: string;
    label: string;
    icon: keyof typeof Ionicons.glyphMap;
    route: keyof RootStackParamList;
  }> = [
    { key: 'finance', label: copy.money, icon: 'cash-outline', route: 'FinancialAdvisory' },
    { key: 'health', label: copy.cropHealth, icon: 'medkit-outline', route: 'HealthCheckup' },
    { key: 'fertilizer', label: copy.fertilizer, icon: 'leaf-outline', route: 'FertilizerAdvice' },
    { key: 'pesticides', label: copy.pest, icon: 'bug-outline', route: 'PestControl' },
  ];

  return (
    <View style={styles.screen}>
      <View pointerEvents="none" style={styles.blobOne} />
      <View pointerEvents="none" style={styles.blobTwo} />

      <SafeAreaView style={styles.safe}>
        <ScrollView
          contentContainerStyle={[
            styles.content,
            { paddingBottom: Math.max(insets.bottom, 16) + 108 },
          ]}
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.header}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={userName}
              onPress={() => navigation.navigate('Profile')}
              style={styles.avatar}
            >
              <Text style={styles.avatarLetter}>{initial}</Text>
            </Pressable>

            <View style={styles.welcomeBlock}>
              <Text style={[styles.welcomeCursive, isIndic && styles.welcomeIndic]}>{copy.welcome}</Text>
              <Text style={styles.userName} numberOfLines={1}>
                {userName}
              </Text>
            </View>

            <Pressable
              accessibilityRole="button"
              accessibilityLabel={copy.options}
              onPress={() => setMenuOpen(true)}
              style={styles.menuBox}
            >
              <View style={styles.menuLine} />
              <View style={styles.menuLine} />
              <View style={styles.menuLine} />
            </Pressable>
          </View>

          {weather ? <WeatherCard weather={weather} /> : <View style={styles.weatherPlaceholder} />}

          <View style={styles.getPlanCard}>
            <Text style={styles.getPlanTitle}>{copy.getPlanTitle}</Text>
            <View style={styles.stepsRow}>
              <View style={styles.step}>
                <View style={styles.stepIconBox}>
                  <View style={[styles.finderCorner, styles.finderTl]} />
                  <View style={[styles.finderCorner, styles.finderTr]} />
                  <View style={[styles.finderCorner, styles.finderBl]} />
                  <View style={[styles.finderCorner, styles.finderBr]} />
                  <Ionicons name="leaf" size={22} color="#8B5E3C" />
                </View>
                <Text style={styles.stepLabel}>{copy.stepPhoto}</Text>
              </View>
              <Ionicons name="chevron-forward" size={16} color={colors.mutedSage} />
              <View style={styles.step}>
                <View style={styles.stepIconBox}>
                  <Ionicons name="phone-portrait-outline" size={22} color={colors.text} />
                  <View style={styles.stepBadge}>
                    <Ionicons name="checkmark" size={10} color={colors.onPrimary} />
                  </View>
                </View>
                <Text style={styles.stepLabel}>{copy.stepSeePlan}</Text>
              </View>
              <Ionicons name="chevron-forward" size={16} color={colors.mutedSage} />
              <View style={styles.step}>
                <View style={styles.stepIconBox}>
                  <Ionicons name="leaf-outline" size={24} color={colors.primary} />
                </View>
                <Text style={styles.stepLabel}>{copy.stepFollow}</Text>
              </View>
            </View>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={copy.takePicture}
              onPress={openCamera}
              style={({ pressed }) => [styles.takePhotoBtn, pressed && styles.takePhotoBtnPressed]}
            >
              <Text style={styles.takePhotoText}>{copy.takePicture}</Text>
            </Pressable>
          </View>

          <Pressable
            accessibilityRole="button"
            accessibilityLabel={copy.viewPlans}
            onPress={() => navigation.navigate('Plans')}
            style={({ pressed }) => [styles.viewPlansBtn, pressed && styles.quickTilePressed]}
          >
            <Text style={styles.viewPlansText}>{copy.viewPlans}</Text>
            <Ionicons name="chevron-forward" size={18} color={colors.primary} />
          </Pressable>

          <View style={styles.quickBlock}>
            <Text style={styles.quickHeading}>{copy.quickHeading}</Text>
            <Text style={styles.quickLede}>{copy.quickLede}</Text>
            <View style={styles.quickGrid}>
              {quickActions.map((action) => (
                <Pressable
                  key={action.key}
                  accessibilityRole="button"
                  accessibilityLabel={action.label}
                  onPress={() => navigation.navigate(action.route as never)}
                  style={({ pressed }) => [
                    styles.quickTile,
                    { width: tileWidth },
                    pressed && styles.quickTilePressed,
                  ]}
                >
                  <View style={styles.quickIcon}>
                    <Ionicons name={action.icon} size={22} color={colors.primary} />
                  </View>
                  <Text style={styles.quickLabel}>{action.label}</Text>
                </Pressable>
              ))}
            </View>
          </View>
        </ScrollView>
      </SafeAreaView>

      <Modal visible={menuOpen} transparent animationType="fade" onRequestClose={() => setMenuOpen(false)}>
        <Pressable style={styles.menuBackdrop} onPress={() => setMenuOpen(false)}>
          <Pressable style={styles.menuSheet} onPress={() => {}}>
            <Text style={styles.menuTitle}>{copy.options}</Text>
            <View style={styles.themeRow}>
              <Text style={styles.themeLabel}>{copy.darkTheme}</Text>
              <Switch
                value={isDark}
                onValueChange={toggleScheme}
                trackColor={{ false: colors.border, true: colors.primary }}
                thumbColor={isDark ? colors.onPrimary : colors.surface}
                accessibilityLabel={copy.darkTheme}
              />
            </View>
            <Text style={styles.langHeading}>{copy.language}</Text>
            {LANGUAGES.map((lang) => {
              const selected = languageId === lang.id;
              return (
                <Pressable
                  key={lang.id}
                  accessibilityRole="button"
                  accessibilityState={{ selected }}
                  onPress={async () => {
                    await saveLanguageId(lang.id);
                    setLanguageId(lang.id);
                    setMenuOpen(false);
                  }}
                  style={styles.langRow}
                >
                  <Text style={[styles.langText, selected && styles.langTextSelected]}>
                    {lang.nativeLabel}
                  </Text>
                  {selected ? <Ionicons name="checkmark" size={18} color={colors.primary} /> : null}
                </Pressable>
              );
            })}
            <Text style={styles.menuItem}>{copy.settingsSoon}</Text>
            <Pressable onPress={() => setMenuOpen(false)} style={styles.menuClose}>
              <Text style={styles.menuCloseText}>{copy.close}</Text>
            </Pressable>
          </Pressable>
        </Pressable>
      </Modal>

      <Modal visible={Boolean(previewUri)} transparent animationType="fade" onRequestClose={() => setPreviewUri(null)}>
        <View style={styles.previewBackdrop}>
          <View style={styles.previewSheet}>
            {previewUri ? (
              <Image source={{ uri: previewUri }} style={styles.previewImage} resizeMode="cover" />
            ) : null}
            <View style={styles.previewActions}>
              <Pressable
                onPress={openCamera}
                style={styles.previewSecondary}
                accessibilityRole="button"
                accessibilityLabel={copy.retake}
              >
                <Text style={styles.previewSecondaryText}>{copy.retake}</Text>
              </Pressable>
              <Pressable
                onPress={sendPhotoToAskAI}
                style={styles.previewPrimary}
                accessibilityRole="button"
                accessibilityLabel={copy.looksGood}
              >
                <Text style={styles.previewPrimaryText}>{copy.looksGood}</Text>
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const makeStyles = (colors: ThemeColors) =>
  StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: colors.background,
  },
  blobOne: {
    position: 'absolute',
    top: -40,
    right: -50,
    width: 180,
    height: 180,
    borderRadius: 90,
    backgroundColor: colors.lightGreen,
    opacity: 0.55,
  },
  blobTwo: {
    position: 'absolute',
    bottom: 80,
    left: -60,
    width: 160,
    height: 160,
    borderRadius: 80,
    backgroundColor: colors.paleSage,
    opacity: 0.7,
  },
  safe: {
    flex: 1,
  },
  content: {
    paddingHorizontal: spacing.screen,
    paddingTop: spacing.sm,
    gap: spacing.lg,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: 52,
  },
  avatar: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarLetter: {
    color: colors.onPrimary,
    fontFamily: fonts.bold,
    fontSize: 18,
  },
  welcomeBlock: {
    flex: 1,
    marginHorizontal: spacing.compact,
    alignItems: 'center',
  },
  welcomeCursive: {
    fontFamily: fonts.cursive,
    fontSize: 26,
    color: colors.primary,
    lineHeight: 32,
  },
  welcomeIndic: {
    fontFamily: fonts.semibold,
    fontSize: 18,
    lineHeight: 24,
  },
  userName: {
    fontFamily: fonts.serif,
    fontSize: 22,
    color: colors.text,
    marginTop: -4,
  },
  menuBox: {
    width: 44,
    height: 44,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
  },
  menuLine: {
    width: 16,
    height: 2,
    borderRadius: 1,
    backgroundColor: colors.primary,
  },
  weatherPlaceholder: {
    height: 150,
    borderRadius: 16,
    backgroundColor: colors.paleSage,
  },
  getPlanCard: {
    backgroundColor: colors.surface,
    borderColor: colors.border,
    borderWidth: 1,
    borderRadius: 22,
    paddingHorizontal: spacing.card,
    paddingTop: spacing.lg,
    paddingBottom: spacing.lg,
    minHeight: 268,
    justifyContent: 'space-between',
  },
  getPlanTitle: {
    color: colors.text,
    fontFamily: fonts.bold,
    fontSize: 22,
    marginBottom: spacing.md,
  },
  stepsRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    marginBottom: spacing.lg,
  },
  step: {
    flex: 1,
    alignItems: 'center',
  },
  stepIconBox: {
    width: 58,
    height: 58,
    borderRadius: 14,
    backgroundColor: colors.paleSage,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.sm,
  },
  finderCorner: {
    position: 'absolute',
    width: 12,
    height: 12,
    borderColor: colors.textMuted,
  },
  finderTl: {
    top: 8,
    left: 8,
    borderTopWidth: 2,
    borderLeftWidth: 2,
  },
  finderTr: {
    top: 8,
    right: 8,
    borderTopWidth: 2,
    borderRightWidth: 2,
  },
  finderBl: {
    bottom: 8,
    left: 8,
    borderBottomWidth: 2,
    borderLeftWidth: 2,
  },
  finderBr: {
    bottom: 8,
    right: 8,
    borderBottomWidth: 2,
    borderRightWidth: 2,
  },
  stepBadge: {
    position: 'absolute',
    right: 8,
    bottom: 8,
    width: 16,
    height: 16,
    borderRadius: 8,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepLabel: {
    color: colors.text,
    fontFamily: fonts.medium,
    fontSize: 12,
    textAlign: 'center',
    lineHeight: 16,
  },
  takePhotoBtn: {
    backgroundColor: colors.primary,
    borderRadius: 28,
    minHeight: 52,
    alignItems: 'center',
    justifyContent: 'center',
  },
  takePhotoBtnPressed: {
    backgroundColor: colors.primaryDark,
  },
  takePhotoText: {
    color: colors.onPrimary,
    fontFamily: fonts.bold,
    fontSize: 16,
  },
  viewPlansBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 16,
    minHeight: 52,
    paddingHorizontal: spacing.card,
  },
  viewPlansText: {
    color: colors.primary,
    fontFamily: fonts.semibold,
    fontSize: 16,
  },
  previewBackdrop: {
    flex: 1,
    backgroundColor: colors.overlay,
    justifyContent: 'center',
    paddingHorizontal: spacing.screen,
  },
  previewSheet: {
    backgroundColor: colors.surface,
    borderRadius: 20,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: colors.border,
  },
  previewImage: {
    width: '100%',
    height: 320,
    backgroundColor: colors.paleSage,
  },
  previewActions: {
    flexDirection: 'row',
    gap: spacing.md,
    padding: spacing.md,
  },
  previewSecondary: {
    flex: 1,
    minHeight: 48,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  previewSecondaryText: {
    color: colors.text,
    fontFamily: fonts.semibold,
    fontSize: 15,
  },
  previewPrimary: {
    flex: 1,
    minHeight: 48,
    borderRadius: 14,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  previewPrimaryText: {
    color: colors.onPrimary,
    fontFamily: fonts.bold,
    fontSize: 15,
  },
  quickBlock: {
    marginTop: 80,
    paddingBottom: spacing.md,
  },
  quickHeading: {
    color: colors.text,
    fontFamily: fonts.serif,
    fontSize: 28,
    marginBottom: spacing.xs,
  },
  quickLede: {
    color: colors.textMuted,
    fontFamily: fonts.body,
    fontSize: 15,
    lineHeight: 22,
    marginBottom: spacing.md,
  },
  quickGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.md,
  },
  quickTile: {
    minHeight: 124,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 18,
    padding: spacing.md,
    justifyContent: 'space-between',
  },
  quickTilePressed: {
    backgroundColor: colors.selectedCard,
  },
  quickIcon: {
    width: 42,
    height: 42,
    borderRadius: 14,
    backgroundColor: colors.paleSage,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.sm,
  },
  quickLabel: {
    color: colors.text,
    fontFamily: fonts.semibold,
    fontSize: 15,
    lineHeight: 20,
  },
  menuBackdrop: {
    flex: 1,
    backgroundColor: colors.overlay,
    justifyContent: 'flex-start',
    alignItems: 'flex-end',
    paddingTop: 72,
    paddingRight: spacing.screen,
  },
  menuSheet: {
    backgroundColor: colors.surface,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.card,
    width: 268,
  },
  langHeading: {
    color: colors.secondary,
    fontFamily: fonts.semibold,
    fontSize: 13,
    marginTop: spacing.sm,
    marginBottom: spacing.xs,
  },
  langRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    minHeight: 40,
  },
  langText: {
    color: colors.textMuted,
    fontFamily: fonts.body,
    fontSize: 15,
  },
  langTextSelected: {
    color: colors.primary,
    fontFamily: fonts.semibold,
  },
  themeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: spacing.compact,
    marginBottom: spacing.sm,
  },
  themeLabel: {
    color: colors.text,
    fontFamily: fonts.semibold,
    fontSize: 15,
  },
  menuTitle: {
    color: colors.text,
    fontFamily: fonts.semibold,
    fontSize: 16,
    marginBottom: spacing.md,
  },
  menuItem: {
    color: colors.textMuted,
    fontFamily: fonts.body,
    fontSize: 15,
    paddingVertical: spacing.compact,
  },
  menuClose: {
    marginTop: spacing.sm,
    minHeight: 44,
    justifyContent: 'center',
  },
  menuCloseText: {
    color: colors.primary,
    fontFamily: fonts.semibold,
    fontSize: 15,
  },
});
