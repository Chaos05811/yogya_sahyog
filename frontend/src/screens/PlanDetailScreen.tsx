import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect } from '@react-navigation/native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useCallback, useMemo, useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';

import { PlanMilestoneFlow } from '../components/plans/PlanMilestoneFlow';
import { TAB_BAR_CONTENT_HEIGHT } from '../constants/tabs';
import { getPlanJourney, guessCropName } from '../data/mockPlanJourney';
import { getPlanById } from '../services/plan';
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

  const cropName = plan?.cropName ?? (plan ? guessCropName(plan.title) : 'Crop');
  const milestones = useMemo(() => (plan ? getPlanJourney(plan) : []), [plan]);
  const ongoing = plan?.status === 'ongoing';

  function saveChange() {
    const next = changeNote.trim();
    if (!next) {
      return;
    }
    setSavedNote(next);
    setChangeNote('');
  }

  return (
    <View style={styles.screen}>
      <SafeAreaView style={styles.safe} edges={['top']}>
        <KeyboardAvoidingView
          style={styles.flex}
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        >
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
              <Text style={styles.headerTitle}>Plan</Text>
              <Text style={styles.headerSubtitle} numberOfLines={1}>
                {plan?.season ?? 'From sowing to harvest'}
              </Text>
            </View>
            <View style={styles.headerSide} />
          </View>

          <ScrollView
            keyboardShouldPersistTaps="handled"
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
                <View style={styles.cropCard}>
                  <Text style={styles.cropKicker}>Crop</Text>
                  <Text style={styles.cropName}>{cropName}</Text>
                  <Text style={styles.cropMeta}>{plan.title}</Text>
                  <View style={[styles.statusPill, ongoing ? styles.statusLive : styles.statusPast]}>
                    <Text style={[styles.statusText, ongoing ? styles.statusLiveText : styles.statusPastText]}>
                      {ongoing ? 'Active' : 'Completed'}
                    </Text>
                  </View>
                </View>

                <Text style={styles.sectionTitle}>Season flow</Text>
                <PlanMilestoneFlow milestones={milestones} />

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
              </>
            ) : (
              <Text style={styles.missing}>This plan could not be found.</Text>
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
    cropCard: {
      backgroundColor: colors.elevatedSurface,
      borderWidth: 1,
      borderColor: colors.border,
      borderRadius: 16,
      paddingHorizontal: 16,
      paddingVertical: 16,
      marginBottom: 28,
    },
    cropKicker: {
      fontFamily: fonts.medium,
      fontSize: 12,
      color: colors.textMuted,
    },
    cropName: {
      marginTop: 4,
      fontFamily: fonts.semibold,
      fontSize: 26,
      lineHeight: 32,
      color: colors.text,
    },
    cropMeta: {
      marginTop: 4,
      fontFamily: fonts.body,
      fontSize: 14,
      lineHeight: 20,
      color: colors.textMuted,
    },
    statusPill: {
      alignSelf: 'flex-start',
      marginTop: 12,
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
    missing: {
      fontFamily: fonts.body,
      fontSize: 15,
      lineHeight: 22,
      color: colors.textMuted,
    },
  });
