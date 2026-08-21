import { Ionicons } from '@expo/vector-icons';
import type { BottomTabScreenProps } from '@react-navigation/bottom-tabs';
import type { CompositeScreenProps } from '@react-navigation/native';
import { useFocusEffect } from '@react-navigation/native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useCallback, useState } from 'react';
import {
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';

import { WeatherCard } from '../components/WeatherCard';
import { AskAIFab } from '../components/AskAIFab';
import { WorkingPlansHomeBlock } from '../components/home/WorkingPlansHomeBlock';
import { PhotoSourceSheet, type PhotoCaptureCopy } from '../components/PhotoCapture';
import { PLACEHOLDER_USER_NAME } from '../constants/app';
import { getHomeCopy } from '../i18n/home';
import { pickPhoto, type PhotoSource } from '../services/photoPicker';
import { getFarmerProfile } from '../services/farmerProfile';
import { getCurrentlyWorkingPlans } from '../services/plan';
import { uploadPhoto } from '../services/convo';
import { getSessionUser } from '../services/firebaseAuth';
import { getCurrentUser, getLanguageId } from '../services/userStore';
import { spacing } from '../theme/spacing';
import { useColors, useThemedStyles } from '../theme/ThemeProvider';
import type { ThemeColors } from '../theme/colors';
import { fonts } from '../theme/typography';
import type { FarmPlan, HomeStackParamList, MainTabParamList, RootStackParamList } from '../types';

type Props = CompositeScreenProps<
  NativeStackScreenProps<HomeStackParamList, 'Home'>,
  CompositeScreenProps<
    BottomTabScreenProps<MainTabParamList>,
    NativeStackScreenProps<RootStackParamList>
  >
>;

export function HomeScreen({ navigation }: Props) {
  const insets = useSafeAreaInsets();
  const { width: windowWidth } = useWindowDimensions();
  const tileWidth = (windowWidth - spacing.screen * 2 - spacing.md) / 2;
  const colors = useColors();
  const styles = useThemedStyles(makeStyles);
  const [userName, setUserName] = useState(PLACEHOLDER_USER_NAME);
  const [languageId, setLanguageId] = useState('en');
  const [sourceOpen, setSourceOpen] = useState(false);
  const [workingPlans, setWorkingPlans] = useState<FarmPlan[]>([]);
  const initial = userName.trim().charAt(0).toUpperCase() || 'Y';
  const copy = getHomeCopy(languageId);
  const isIndic = languageId === 'hi' || languageId === 'gu';
  const photoCopy: PhotoCaptureCopy = {
    camera: copy.camera,
    gallery: copy.gallery,
    cancel: copy.cancel,
    photoSourceTitle: copy.photoSourceTitle,
    photoSourceLede: copy.photoSourceLede,
    retake: copy.retake,
    ok: copy.ok,
    back: copy.back,
  };

  useFocusEffect(
    useCallback(() => {
      let active = true;

      async function loadHome() {
        const [session, localUser, lang, profile, working] = await Promise.all([
          getSessionUser(),
          getCurrentUser(),
          getLanguageId(),
          getFarmerProfile(),
          getCurrentlyWorkingPlans(),
        ]);
        if (active) {
          setLanguageId(lang);
          setWorkingPlans(working);
          const nextName =
            profile?.name?.trim() || localUser?.name?.trim() || session?.name?.trim();
          if (nextName) {
            setUserName(nextName);
          }
        }
      }

      loadHome();
      return () => {
        active = false;
      };
    }, []),
  );

  function capturePhoto(source: PhotoSource) {
    setSourceOpen(false);
    setTimeout(async () => {
      const result = await pickPhoto(source);
      if (result.ok) {
        let s3Key: string | undefined;
        try {
          s3Key = await uploadPhoto(result.uri);
        } catch {
          s3Key = undefined;
        }
        navigation.navigate('AskAI', {
          intent: 'diagnose',
          imageUri: result.uri,
          s3Key,
          prompt: copy.diagnoseMessage,
        });
        return;
      }
      if (result.reason === 'denied') {
        Alert.alert(
          source === 'camera' ? copy.cameraDeniedTitle : copy.galleryDeniedTitle,
          source === 'camera' ? copy.cameraDeniedBody : copy.galleryDeniedBody,
        );
        return;
      }
      if (result.reason === 'failed') {
        Alert.alert(copy.cameraError);
      }
    }, 280);
  }

  const quickActions: Array<{
    key: string;
    label: string;
    icon: keyof typeof Ionicons.glyphMap;
    route: keyof RootStackParamList;
  }> = [
    { key: 'finance', label: copy.money, icon: 'cash-outline', route: 'FinancialSupport' },
    { key: 'schemes', label: copy.schemes, icon: 'ribbon-outline', route: 'Schemes' },
    { key: 'fertilizer', label: copy.fertilizer, icon: 'leaf-outline', route: 'FertilizerAdvice' },
    { key: 'pesticides', label: copy.pest, icon: 'bug-outline', route: 'PestControl' },
  ];

  return (
    <View style={styles.screen}>
      <View pointerEvents="none" style={styles.blobOne} />
      <View pointerEvents="none" style={styles.blobTwo} />

      <SafeAreaView style={styles.safe} edges={['top']}>
        <ScrollView
          contentContainerStyle={[
            styles.content,
            { paddingBottom: Math.max(insets.bottom, 16) + 108 },
          ]}
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.header}>
            <View
              accessibilityElementsHidden
              importantForAccessibility="no-hide-descendants"
              style={styles.avatar}
            >
              <Text style={styles.avatarLetter}>{initial}</Text>
            </View>

            <View style={styles.welcomeBlock}>
              <Text style={[styles.welcomeCursive, isIndic && styles.welcomeIndic]}>{copy.welcome}</Text>
              <Text style={styles.userName} numberOfLines={1}>
                {userName}
              </Text>
            </View>

            <View style={styles.headerSide} />
          </View>

          <WeatherCard languageId={languageId} />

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
                  <Ionicons name="cloud-upload-outline" size={22} color={colors.text} />
                </View>
                <Text style={styles.stepLabel}>{copy.stepUpload}</Text>
              </View>
              <Ionicons name="chevron-forward" size={16} color={colors.mutedSage} />
              <View style={styles.step}>
                <View style={styles.stepIconBox}>
                  <Ionicons name="pulse-outline" size={24} color={colors.primary} />
                </View>
                <Text style={styles.stepLabel}>{copy.stepAnalysis}</Text>
              </View>
            </View>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={copy.takePicture}
              onPress={() => setSourceOpen(true)}
              style={({ pressed }) => [styles.takePhotoBtn, pressed && styles.takePhotoBtnPressed]}
            >
              <Text style={styles.takePhotoText}>{copy.takePicture}</Text>
            </Pressable>
          </View>

          <WorkingPlansHomeBlock
            plans={workingPlans}
            onOpenPlan={(planId) => navigation.navigate('PlanDetail', { planId })}
          />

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
                  <Text style={styles.quickLabel} numberOfLines={2}>
                    {action.label}
                  </Text>
                </Pressable>
              ))}
            </View>
          </View>
        </ScrollView>
      </SafeAreaView>

      <PhotoSourceSheet
        visible={sourceOpen}
        copy={photoCopy}
        onClose={() => setSourceOpen(false)}
        onPick={capturePhoto}
      />
      <AskAIFab />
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
  headerSide: {
    width: 44,
    height: 44,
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
    fontSize: 20,
    lineHeight: 26,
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
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 18,
    padding: spacing.md,
    minHeight: 122,
    justifyContent: 'flex-start',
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
    minHeight: 40,
  },
});
