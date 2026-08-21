import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect } from '@react-navigation/native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useCallback, useMemo, useState } from 'react';
import {
  Alert,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';

import { PhotoSourceSheet, type PhotoCaptureCopy } from '../components/PhotoCapture';
import { AskAIFab } from '../components/AskAIFab';
import { KeyboardAvoidScreen } from '../components/KeyboardAvoidScreen';
import { LeafCelebrationAnimation } from '../components/LeafCelebrationAnimation';
import { PLAN_PHOTO_STAGES, PlanMilestoneFlow } from '../components/plans/PlanMilestoneFlow';
import { TAB_BAR_CONTENT_HEIGHT } from '../constants/tabs';
import { useLanguageId } from '../hooks/useLiveCopy';
import { getHomeCopy } from '../i18n/home';
import {
  formatPlansTemplate,
  getPlansCopy,
  translateCropName,
  translateSeasonLabel,
} from '../i18n/plans';
import { getPlanJourney, getPlanWorkSteps, guessCropName } from '../data/mockPlanJourney';
import {
  addPlanStagePhoto,
  deletePlan,
  getPlanById,
  updatePlanStepDone,
} from '../services/plan';
import { pickPhoto, type PhotoSource } from '../services/photoPicker';
import type { ThemeColors } from '../theme/colors';
import { useColors, useThemedStyles } from '../theme/ThemeProvider';
import { fonts } from '../theme/typography';
import { spacing } from '../theme/spacing';
import type { FarmPlan, HomeStackParamList } from '../types';

type Props = NativeStackScreenProps<HomeStackParamList, 'PlanDetail'>;

export function PlanDetailScreen({ navigation, route }: Props) {
  const { planId } = route.params;
  const insets = useSafeAreaInsets();
  const colors = useColors();
  const styles = useThemedStyles(makeStyles);
  const languageId = useLanguageId() ?? 'en';
  const copy = getPlansCopy(languageId);
  const homeCopy = getHomeCopy(languageId);
  const [plan, setPlan] = useState<FarmPlan | null>(null);
  const [sourceOpen, setSourceOpen] = useState(false);
  const [uploadStageId, setUploadStageId] = useState<string | null>(null);
  const [uploadingStageId, setUploadingStageId] = useState<string | null>(null);
  const [togglingStageId, setTogglingStageId] = useState<string | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [localPhotoUris, setLocalPhotoUris] = useState<Record<string, string>>({});
  const [showCelebration, setShowCelebration] = useState(false);

  useFocusEffect(
    useCallback(() => {
      let active = true;
      getPlanById(planId).then((next) => {
        if (active) {
          setPlan(next);
        }
      });
      return () => {
        active = false;
      };
    }, [planId]),
  );

  const cropName =
    translateCropName(plan?.cropName ?? (plan ? guessCropName(plan.title) : ''), languageId) ||
    copy.cropFallback;
  const seasonLabel = plan?.season
    ? translateSeasonLabel(plan.season, languageId)
    : copy.seasonFallbackWorking;
  const milestones = useMemo(() => (plan ? getPlanJourney(plan) : []), [plan]);
  const workSteps = useMemo(() => (plan ? getPlanWorkSteps(plan) : []), [plan]);
  const doneStepCount = useMemo(
    () => workSteps.filter((step) => step.status === 'done').length,
    [workSteps],
  );
  const ongoing = plan?.status === 'ongoing';
  const photoCopy: PhotoCaptureCopy = {
    camera: homeCopy.camera,
    gallery: homeCopy.gallery,
    cancel: homeCopy.cancel,
    photoSourceTitle: homeCopy.photoSourceTitle,
    photoSourceLede: homeCopy.photoSourceLede,
    retake: homeCopy.retake,
    ok: homeCopy.ok,
    back: homeCopy.back,
  };

  const serverPhotos = useMemo(() => {
    const photos = plan?.photos || {};
    const staged: Record<string, string> = {};
    for (const stageId of PLAN_PHOTO_STAGES) {
      if (photos[stageId]) {
        staged[stageId] = photos[stageId];
      }
    }
    return staged;
  }, [plan?.photos]);

  function openUpload(stageId: string) {
    setUploadStageId(stageId);
    setSourceOpen(true);
  }

  async function toggleStepDone(stepId: string, done: boolean) {
    if (!plan || togglingStageId) {
      return;
    }
    const wasAllDone =
      workSteps.length > 0 && workSteps.every((step) => step.status === 'done');
    setTogglingStageId(stepId);
    try {
      const updated = await updatePlanStepDone({ plan, stepId, done });
      setPlan(updated);
      if (done && !wasAllDone) {
        const nextWork = getPlanWorkSteps(updated);
        const nowAllDone =
          nextWork.length > 0 && nextWork.every((step) => step.status === 'done');
        if (nowAllDone) {
          setShowCelebration(true);
        }
      }
    } catch (error) {
      Alert.alert(error instanceof Error ? error.message : copy.updateStepFailed);
    } finally {
      setTogglingStageId(null);
    }
  }

  function confirmDeletePlan() {
    if (!plan || deleting) {
      return;
    }
    Alert.alert(copy.deletePlanConfirmTitle, copy.deletePlanConfirmBody, [
      { text: copy.cancel, style: 'cancel' },
      {
        text: copy.delete,
        style: 'destructive',
        onPress: () => {
          void (async () => {
            setDeleting(true);
            try {
              await deletePlan(plan.id);
              navigation.goBack();
            } catch (error) {
              Alert.alert(error instanceof Error ? error.message : copy.deleteFailed);
            } finally {
              setDeleting(false);
            }
          })();
        },
      },
    ]);
  }

  function capturePhoto(source: PhotoSource) {
    const stageId = uploadStageId;
    setSourceOpen(false);
    if (!stageId || !plan) {
      return;
    }
    setTimeout(() => {
      void (async () => {
        const result = await pickPhoto(source);
        if (!result.ok) {
          if (result.reason === 'denied') {
            Alert.alert(
              source === 'camera' ? homeCopy.cameraDeniedTitle : homeCopy.galleryDeniedTitle,
              source === 'camera' ? homeCopy.cameraDeniedBody : homeCopy.galleryDeniedBody,
            );
          } else if (result.reason === 'failed') {
            Alert.alert(homeCopy.cameraError);
          }
          return;
        }

        setLocalPhotoUris((prev) => ({ ...prev, [stageId]: result.uri }));
        setUploadingStageId(stageId);
        try {
          const updated = await addPlanStagePhoto({
            planId: plan.id,
            stageId,
            localUri: result.uri,
          });
          setPlan(updated);
        } catch (error) {
          Alert.alert(
            error instanceof Error ? error.message : copy.uploadFailed,
          );
        } finally {
          setUploadingStageId(null);
          setUploadStageId(null);
        }
      })();
    }, 280);
  }

  return (
    <View style={styles.screen}>
      <SafeAreaView style={styles.safe} edges={['top']}>
        <KeyboardAvoidScreen style={styles.flex}>
          <View style={styles.header}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={copy.back}
              onPress={() => navigation.goBack()}
              style={styles.backBtn}
            >
              <Ionicons name="chevron-back" size={22} color={colors.primary} />
            </Pressable>
            <View style={styles.headerCopy} pointerEvents="none">
              <Text style={styles.headerTitle} numberOfLines={1}>
                {cropName}
              </Text>
              <Text style={styles.headerSubtitle} numberOfLines={1}>
                {seasonLabel}
              </Text>
            </View>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={copy.deletePlan}
              disabled={!plan || deleting}
              onPress={confirmDeletePlan}
              style={({ pressed }) => [
                styles.deleteBtn,
                pressed && styles.deleteBtnPressed,
                (!plan || deleting) && styles.deleteBtnDisabled,
              ]}
            >
              <Ionicons name="trash-outline" size={20} color={colors.error} />
            </Pressable>
          </View>

          <ScrollView
            keyboardShouldPersistTaps="handled"
            keyboardDismissMode={Platform.OS === 'ios' ? 'interactive' : 'on-drag'}
            showsVerticalScrollIndicator={false}
            contentContainerStyle={[
              styles.content,
              {
                paddingBottom: TAB_BAR_CONTENT_HEIGHT + Math.max(insets.bottom, 8) + 28,
              },
            ]}
          >
            {plan ? (
              <>
                <View style={styles.statusRow}>
                  <View style={[styles.statusPill, ongoing ? styles.statusLive : styles.statusPast]}>
                    <Text style={[styles.statusText, ongoing ? styles.statusLiveText : styles.statusPastText]}>
                      {ongoing ? copy.active : copy.completed}
                    </Text>
                  </View>
                  {workSteps.length > 0 ? (
                    <Text style={styles.progressText}>
                      {formatPlansTemplate(copy.stepsDone, {
                        done: doneStepCount,
                        total: workSteps.length,
                      })}
                    </Text>
                  ) : null}
                </View>

                <Text style={styles.sectionTitle}>{copy.seasonFlow}</Text>
                {plan.description ? (
                  <Text style={styles.planDescription}>{plan.description}</Text>
                ) : null}

                <PlanMilestoneFlow
                  milestones={milestones}
                  photoUris={localPhotoUris}
                  uploadedStages={serverPhotos}
                  uploadingStageId={uploadingStageId}
                  onUploadPhoto={openUpload}
                  canMarkDone={Boolean(plan)}
                  togglingStageId={togglingStageId}
                  onToggleDone={toggleStepDone}
                />

                {!ongoing && workSteps.length > 0 ? (
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel={copy.viewSeasonResult}
                    onPress={() => navigation.navigate('Result', { planId: plan.id })}
                    style={({ pressed }) => [
                      styles.resultBtn,
                      pressed && styles.resultBtnPressed,
                    ]}
                  >
                    <Ionicons name="analytics-outline" size={18} color={colors.onPrimary} />
                    <Text style={styles.resultBtnText}>{copy.viewSeasonResult}</Text>
                  </Pressable>
                ) : null}

                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={copy.deletePlan}
                  disabled={deleting}
                  onPress={confirmDeletePlan}
                  style={({ pressed }) => [
                    styles.deletePlanRow,
                    pressed && styles.deletePlanRowPressed,
                    deleting && styles.deleteBtnDisabled,
                  ]}
                >
                  <Ionicons name="trash-outline" size={18} color={colors.error} />
                  <Text style={styles.deletePlanText}>
                    {deleting ? copy.deleting : copy.deletePlan}
                  </Text>
                </Pressable>
              </>
            ) : (
              <Text style={styles.missing}>{copy.planMissing}</Text>
            )}
          </ScrollView>
        </KeyboardAvoidScreen>
      </SafeAreaView>

      <PhotoSourceSheet
        visible={sourceOpen}
        copy={photoCopy}
        onClose={() => {
          setSourceOpen(false);
          setUploadStageId(null);
        }}
        onPick={capturePhoto}
      />
      <LeafCelebrationAnimation
        trigger={showCelebration}
        leafCount={30}
        speed={1}
        title={copy.celebrationTitle}
        subtitle={copy.celebrationSubtitle}
        enableHaptics
        enableSound
        muted={false}
        soundSource={require('../../assets/sounds/leaf-celebration.mp3')}
        onComplete={() => {
          setShowCelebration(false);
          navigation.navigate('Result', { planId });
        }}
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
    safe: {
      flex: 1,
    },
    flex: {
      flex: 1,
    },
    header: {
      flexDirection: 'row',
      alignItems: 'center',
      paddingHorizontal: spacing.screen,
      paddingTop: spacing.sm,
      paddingBottom: spacing.md,
      gap: spacing.sm,
    },
    backBtn: {
      width: 44,
      height: 44,
      borderRadius: 12,
      borderWidth: 1,
      borderColor: colors.border,
      backgroundColor: colors.surface,
      alignItems: 'center',
      justifyContent: 'center',
      zIndex: 1,
    },
    deleteBtn: {
      width: 44,
      height: 44,
      borderRadius: 12,
      borderWidth: 1,
      borderColor: colors.border,
      backgroundColor: colors.surface,
      alignItems: 'center',
      justifyContent: 'center',
      zIndex: 1,
    },
    deleteBtnPressed: {
      backgroundColor: colors.paleSage,
    },
    deleteBtnDisabled: {
      opacity: 0.5,
    },
    headerSide: {
      width: 44,
      height: 44,
    },
    headerCopy: {
      flex: 1,
      minWidth: 0,
      alignItems: 'center',
    },
    headerTitle: {
      fontFamily: fonts.serif,
      fontSize: 25,
      lineHeight: 30,
      color: colors.text,
      textAlign: 'center',
    },
    headerSubtitle: {
      marginTop: 4,
      fontFamily: fonts.body,
      fontSize: 13,
      lineHeight: 18,
      color: colors.textMuted,
      textAlign: 'center',
    },
    content: {
      paddingHorizontal: spacing.screen,
    },
    statusRow: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      gap: 12,
      marginBottom: 18,
    },
    statusPill: {
      alignSelf: 'flex-start',
      borderRadius: 999,
      paddingHorizontal: 10,
      paddingVertical: 4,
    },
    statusLive: {
      backgroundColor: colors.paleSage,
    },
    statusPast: {
      backgroundColor: colors.lightGreen,
    },
    statusText: {
      fontFamily: fonts.semibold,
      fontSize: 12,
    },
    statusLiveText: {
      color: colors.primary,
    },
    statusPastText: {
      color: colors.mutedSage,
    },
    progressText: {
      flexShrink: 1,
      fontFamily: fonts.semibold,
      fontSize: 13,
      color: colors.textMuted,
      textAlign: 'right',
    },
    sectionTitle: {
      fontFamily: fonts.semibold,
      fontSize: 20,
      lineHeight: 26,
      color: colors.text,
      marginBottom: 8,
    },
    planDescription: {
      fontFamily: fonts.body,
      fontSize: 14,
      lineHeight: 20,
      color: colors.textMuted,
      marginBottom: 16,
    },
    resultBtn: {
      marginTop: 20,
      minHeight: 48,
      borderRadius: 14,
      backgroundColor: colors.primary,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: 8,
      paddingHorizontal: 14,
    },
    resultBtnPressed: {
      opacity: 0.9,
    },
    resultBtnText: {
      fontFamily: fonts.semibold,
      fontSize: 15,
      color: colors.onPrimary,
    },
    deletePlanRow: {
      marginTop: 12,
      minHeight: 48,
      borderRadius: 14,
      borderWidth: 1,
      borderColor: colors.border,
      backgroundColor: colors.dangerSoft,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: 8,
      paddingHorizontal: 14,
    },
    deletePlanRowPressed: {
      opacity: 0.85,
    },
    deletePlanText: {
      fontFamily: fonts.semibold,
      fontSize: 15,
      color: colors.error,
    },
    missing: {
      fontFamily: fonts.body,
      fontSize: 15,
      lineHeight: 22,
      color: colors.textMuted,
    },
  });
