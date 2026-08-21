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
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';

import { PhotoSourceSheet, type PhotoCaptureCopy } from '../components/PhotoCapture';
import { AskAIFab } from '../components/AskAIFab';
import { KeyboardAvoidScreen } from '../components/KeyboardAvoidScreen';
import {
  PLAN_PHOTO_STAGES,
  PlanMilestoneFlow,
} from '../components/plans/PlanMilestoneFlow';
import { TAB_BAR_CONTENT_HEIGHT } from '../constants/tabs';
import { getHomeCopy } from '../i18n/home';
import { getPlanJourney, getPlanWorkSteps, guessCropName } from '../data/mockPlanJourney';
import { addPlanStagePhoto, deletePlan, getPlanById, updatePlanStepDone } from '../services/plan';
import { pickPhoto, type PhotoSource } from '../services/photoPicker';
import { getLanguageId } from '../services/userStore';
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
  const [plan, setPlan] = useState<FarmPlan | null>(null);
  const [changeNote, setChangeNote] = useState('');
  const [savedNote, setSavedNote] = useState('');
  const [languageId, setLanguageId] = useState('en');
  const [sourceOpen, setSourceOpen] = useState(false);
  const [uploadStageId, setUploadStageId] = useState<string | null>(null);
  const [uploadingStageId, setUploadingStageId] = useState<string | null>(null);
  const [togglingStageId, setTogglingStageId] = useState<string | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [localPhotoUris, setLocalPhotoUris] = useState<Record<string, string>>({});

  useFocusEffect(
    useCallback(() => {
      let active = true;
      getLanguageId().then((lang) => {
        if (active) {
          setLanguageId(lang);
        }
      });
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

  const cropName = plan?.cropName ?? (plan ? guessCropName(plan.title) : 'Crop');
  const milestones = useMemo(() => (plan ? getPlanJourney(plan) : []), [plan]);
  const workSteps = useMemo(() => (plan ? getPlanWorkSteps(plan) : []), [plan]);
  const doneStepCount = useMemo(
    () => workSteps.filter((step) => step.status === 'done').length,
    [workSteps],
  );
  const ongoing = plan?.status === 'ongoing';
  const homeCopy = getHomeCopy(languageId);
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

  function saveChange() {
    const next = changeNote.trim();
    if (!next) {
      return;
    }
    setSavedNote(next);
    setChangeNote('');
  }

  function openUpload(stageId: string) {
    setUploadStageId(stageId);
    setSourceOpen(true);
  }

  async function toggleStepDone(stepId: string, done: boolean) {
    if (!plan || togglingStageId) {
      return;
    }
    setTogglingStageId(stepId);
    try {
      const updated = await updatePlanStepDone({ plan, stepId, done });
      setPlan(updated);
    } catch (error) {
      Alert.alert(error instanceof Error ? error.message : 'Could not update this step.');
    } finally {
      setTogglingStageId(null);
    }
  }

  function confirmDeletePlan() {
    if (!plan || deleting) {
      return;
    }
    Alert.alert(
      'Delete plan?',
      'This removes the crop plan permanently. You cannot undo this.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: () => {
            void (async () => {
              setDeleting(true);
              try {
                await deletePlan(plan.id);
                navigation.goBack();
              } catch (error) {
                Alert.alert(
                  error instanceof Error ? error.message : 'Could not delete this plan.',
                );
              } finally {
                setDeleting(false);
              }
            })();
          },
        },
      ],
    );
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
            error instanceof Error ? error.message : 'Could not upload photo. Try again.',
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
              accessibilityLabel="Back"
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
                {plan?.season ?? 'From sowing to harvest'}
              </Text>
            </View>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Delete plan"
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
                      {ongoing ? 'Active' : 'Completed'}
                    </Text>
                  </View>
                  {workSteps.length > 0 ? (
                    <Text style={styles.progressText}>
                      {doneStepCount} of {workSteps.length} steps done
                    </Text>
                  ) : null}
                </View>

                <Text style={styles.sectionTitle}>Season flow</Text>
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

                {savedNote ? (
                  <View style={styles.savedBox}>
                    <Text style={styles.savedLabel}>Requested change</Text>
                    <Text style={styles.savedBody}>{savedNote}</Text>
                  </View>
                ) : null}

                <View style={styles.capsule}>
                  <TextInput
                    accessibilityLabel="Write required changes"
                    placeholder="Write required changes"
                    placeholderTextColor={colors.textMuted}
                    value={changeNote}
                    onChangeText={setChangeNote}
                    style={styles.capsuleInput}
                    returnKeyType="done"
                    onSubmitEditing={saveChange}
                  />
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel="Save required change"
                    onPress={saveChange}
                    style={styles.capsuleSend}
                  >
                    <Ionicons name="arrow-up" size={18} color={colors.onPrimary} />
                  </Pressable>
                </View>

                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="Delete this crop plan"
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
                    {deleting ? 'Deleting…' : 'Delete plan'}
                  </Text>
                </Pressable>
              </>
            ) : (
              <Text style={styles.missing}>This plan could not be found.</Text>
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
      marginBottom: 16,
    },
    savedBox: {
      marginTop: 8,
      marginBottom: 12,
      backgroundColor: colors.paleSage,
      borderRadius: 12,
      paddingHorizontal: 14,
      paddingVertical: 12,
    },
    savedLabel: {
      fontFamily: fonts.semibold,
      fontSize: 12,
      color: colors.primary,
      marginBottom: 4,
    },
    savedBody: {
      fontFamily: fonts.body,
      fontSize: 14,
      lineHeight: 20,
      color: colors.text,
    },
    capsule: {
      marginTop: 12,
      minHeight: 52,
      borderRadius: 999,
      borderWidth: 1,
      borderColor: colors.border,
      backgroundColor: colors.surface,
      flexDirection: 'row',
      alignItems: 'center',
      paddingLeft: 18,
      paddingRight: 6,
      paddingVertical: 6,
    },
    capsuleInput: {
      flex: 1,
      minWidth: 0,
      fontFamily: fonts.body,
      fontSize: 14,
      color: colors.text,
      paddingVertical: 8,
    },
    capsuleSend: {
      width: 40,
      height: 40,
      borderRadius: 20,
      backgroundColor: colors.primary,
      alignItems: 'center',
      justifyContent: 'center',
      flexShrink: 0,
    },
    deletePlanRow: {
      marginTop: 20,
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
