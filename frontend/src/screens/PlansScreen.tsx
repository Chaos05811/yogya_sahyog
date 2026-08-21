import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect } from '@react-navigation/native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useCallback, useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Circle, Path } from 'react-native-svg';

import { TAB_BAR_CONTENT_HEIGHT } from '../constants/tabs';
import { AskAIFab } from '../components/AskAIFab';
import { goToAskAI } from '../navigation';
import { getAllPlans } from '../services/plan';
import {
  ensureDefaultCurrentlyWorking,
  setPlanCurrentlyWorking,
} from '../services/planWorking';
import type { ThemeColors } from '../theme/colors';
import { useColors, useTheme, useThemedStyles } from '../theme/ThemeProvider';
import { fonts } from '../theme/typography';
import { spacing } from '../theme/spacing';
import type { FarmPlan, HomeStackParamList } from '../types';

type Props = NativeStackScreenProps<HomeStackParamList, 'Plans'>;

type PlanTone = 'working' | 'upcoming' | 'completed';

function SeedSproutMark({ color }: { color: string }) {
  return (
    <Svg width={88} height={88} viewBox="0 0 88 88">
      <Path
        d="M44 72 C 44 58, 44 46, 44 34"
        stroke={color}
        strokeWidth={1.6}
        fill="none"
        strokeLinecap="round"
      />
      <Path
        d="M44 48 C 34 46, 28 38, 30 28 C 38 30, 43 36, 44 44"
        stroke={color}
        strokeWidth={1.6}
        fill="none"
        strokeLinecap="round"
      />
      <Path
        d="M44 42 C 52 38, 60 30, 58 22 C 50 24, 46 32, 44 40"
        stroke={color}
        strokeWidth={1.6}
        fill="none"
        strokeLinecap="round"
      />
      <Circle cx={44} cy={74} r={3.2} fill={color} />
    </Svg>
  );
}

function planTone(plan: FarmPlan): PlanTone {
  if (plan.isCurrentlyWorking) {
    return 'working';
  }
  if (plan.status === 'completed') {
    return 'completed';
  }
  return 'upcoming';
}

function PlanRow({
  plan,
  onPress,
  onToggleWorking,
}: {
  plan: FarmPlan;
  onPress: () => void;
  onToggleWorking: (next: boolean) => void;
}) {
  const colors = useColors();
  const styles = useThemedStyles(makeStyles);
  const tone = planTone(plan);
  const label =
    tone === 'working' ? 'Working' : tone === 'upcoming' ? 'Upcoming' : 'Completed';
  const working = Boolean(plan.isCurrentlyWorking);

  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => [styles.card, pressed && styles.cardPressed]}
    >
      <View style={styles.cardTop}>
        <View
          style={[
            styles.pill,
            tone === 'working' && styles.pillWorking,
            tone === 'upcoming' && styles.pillUpcoming,
            tone === 'completed' && styles.pillCompleted,
          ]}
        >
          <Text
            style={[
              styles.pillText,
              tone === 'working' && styles.pillWorkingText,
              tone === 'upcoming' && styles.pillUpcomingText,
              tone === 'completed' && styles.pillCompletedText,
            ]}
          >
            {label}
          </Text>
        </View>
        <Ionicons name="chevron-forward" size={18} color={colors.textMuted} />
      </View>
      <Text style={styles.cardTitle}>{plan.cropName || plan.title}</Text>
      <Text style={styles.cardMeta} numberOfLines={1}>
        {plan.season ?? (tone === 'working' ? 'From sowing to harvest' : 'Season plan')}
      </Text>
      {tone === 'working' ? (
        <View style={styles.progressTrack} accessibilityLabel="Currently working crop progress">
          <View style={styles.progressFill} />
        </View>
      ) : null}
      <Text style={styles.cardBody} numberOfLines={2}>
        {plan.description}
      </Text>

      <Pressable
        accessibilityRole="checkbox"
        accessibilityState={{ checked: working }}
        accessibilityLabel="Currently working plan"
        onPress={() => {
          onToggleWorking(!working);
        }}
        style={styles.checkRow}
        hitSlop={6}
      >
        <Ionicons
          name={working ? 'checkbox' : 'square-outline'}
          size={22}
          color={working ? colors.primary : colors.textMuted}
        />
        <Text style={[styles.checkLabel, working && styles.checkLabelOn]}>
          Currently working plan
        </Text>
      </Pressable>
    </Pressable>
  );
}

function PlanSection({
  title,
  plans,
  onOpen,
  onToggleWorking,
}: {
  title: string;
  plans: FarmPlan[];
  onOpen: (planId: string) => void;
  onToggleWorking: (planId: string, next: boolean) => void;
}) {
  const styles = useThemedStyles(makeStyles);
  if (plans.length === 0) {
    return null;
  }
  return (
    <>
      <Text style={styles.section}>{title}</Text>
      {plans.map((plan) => (
        <PlanRow
          key={plan.id}
          plan={plan}
          onPress={() => onOpen(plan.id)}
          onToggleWorking={(next) => onToggleWorking(plan.id, next)}
        />
      ))}
    </>
  );
}

export function PlansScreen({ navigation }: Props) {
  const insets = useSafeAreaInsets();
  const colors = useColors();
  const { isDark } = useTheme();
  const styles = useThemedStyles(makeStyles);
  const [plans, setPlans] = useState<FarmPlan[] | null>(null);

  const reload = useCallback(async () => {
    const remote = await getAllPlans();
    const ongoingIds = remote.filter((plan) => plan.status !== 'completed').map((plan) => plan.id);
    const workingIds = await ensureDefaultCurrentlyWorking(ongoingIds);
    const workingSet = new Set(workingIds);
    setPlans(
      remote.map((plan) => ({
        ...plan,
        isCurrentlyWorking: workingSet.has(plan.id),
      })),
    );
  }, []);

  useFocusEffect(
    useCallback(() => {
      let active = true;
      reload().then(() => {
        if (!active) {
          // already unmounted
        }
      });
      return () => {
        active = false;
      };
    }, [reload]),
  );

  async function toggleWorking(planId: string, next: boolean) {
    const workingIds = await setPlanCurrentlyWorking(planId, next);
    const workingSet = new Set(workingIds);
    setPlans((current) =>
      (current ?? []).map((plan) => ({
        ...plan,
        isCurrentlyWorking: workingSet.has(plan.id),
      })),
    );
  }

  const list = plans ?? [];
  const empty = plans !== null && plans.length === 0;

  const { working, upcoming, completed } = useMemo(() => {
    const workingPlans = list.filter((plan) => plan.isCurrentlyWorking);
    const completedPlans = list.filter(
      (plan) => !plan.isCurrentlyWorking && plan.status === 'completed',
    );
    const upcomingPlans = list.filter(
      (plan) => !plan.isCurrentlyWorking && plan.status !== 'completed',
    );
    return {
      working: workingPlans,
      upcoming: upcomingPlans,
      completed: completedPlans,
    };
  }, [list]);

  return (
    <View style={styles.screen}>
      <SafeAreaView style={styles.safe} edges={['top']}>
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
            <Text style={styles.headerTitle}>My Crop Plans</Text>
            <Text style={styles.headerSubtitle}>Track your crops from sowing to harvest.</Text>
          </View>
          {empty || plans === null ? (
            <View style={styles.headerSide} />
          ) : (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Create a new plan"
              onPress={() => goToAskAI({ intent: 'createPlan' })}
              style={styles.backBtn}
            >
              <Ionicons name="add" size={22} color={colors.primary} />
            </Pressable>
          )}
        </View>

        <ScrollView
          contentContainerStyle={[
            styles.content,
            empty && styles.emptyContent,
            { paddingBottom: TAB_BAR_CONTENT_HEIGHT + Math.max(insets.bottom, 8) + 28 },
          ]}
          showsVerticalScrollIndicator={false}
        >
          {empty ? (
            <View style={styles.empty}>
              <View style={[styles.emptyArt, isDark && styles.emptyArtDark]}>
                <SeedSproutMark color={colors.primary} />
              </View>
              <Text style={styles.emptyTitle}>No crop plans yet</Text>
              <Text style={styles.emptyBody}>
                Start a plan to follow your crop from sowing through harvest.
              </Text>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Create Your First Plan"
                onPress={() => goToAskAI({ intent: 'createPlan' })}
                style={styles.primaryBtn}
              >
                <Text style={styles.primaryLabel}>Create Your First Plan</Text>
              </Pressable>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Ask Yogya which crop to grow"
                onPress={() =>
                  goToAskAI({
                    intent: 'chat',
                    prompt: 'Which crop should I grow next on my land?',
                  })
                }
                style={styles.textAction}
              >
                <Text style={styles.textActionLabel}>Ask Yogya which crop to grow</Text>
              </Pressable>
            </View>
          ) : null}

          <PlanSection
            title="Currently working"
            plans={working}
            onOpen={(planId) => navigation.navigate('PlanDetail', { planId })}
            onToggleWorking={toggleWorking}
          />
          <PlanSection
            title="Upcoming"
            plans={upcoming}
            onOpen={(planId) => navigation.navigate('PlanDetail', { planId })}
            onToggleWorking={toggleWorking}
          />
          <PlanSection
            title="Completed"
            plans={completed}
            onOpen={(planId) => navigation.navigate('PlanDetail', { planId })}
            onToggleWorking={toggleWorking}
          />
        </ScrollView>
      </SafeAreaView>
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
      flexGrow: 1,
    },
    emptyContent: {
      justifyContent: 'center',
    },
    empty: {
      alignItems: 'center',
      paddingHorizontal: 8,
    },
    emptyArt: {
      width: 112,
      height: 112,
      borderRadius: 56,
      backgroundColor: colors.paleSage,
      alignItems: 'center',
      justifyContent: 'center',
      marginBottom: 20,
    },
    emptyArtDark: {
      backgroundColor: colors.elevatedSurface,
    },
    emptyTitle: {
      fontFamily: fonts.semibold,
      fontSize: 20,
      lineHeight: 26,
      color: colors.text,
      textAlign: 'center',
    },
    emptyBody: {
      marginTop: 8,
      fontFamily: fonts.body,
      fontSize: 14,
      lineHeight: 20,
      color: colors.textMuted,
      textAlign: 'center',
      maxWidth: 280,
      marginBottom: 24,
    },
    primaryBtn: {
      alignSelf: 'stretch',
      minHeight: 54,
      borderRadius: 14,
      backgroundColor: colors.primary,
      alignItems: 'center',
      justifyContent: 'center',
      paddingHorizontal: 18,
    },
    primaryLabel: {
      fontFamily: fonts.semibold,
      fontSize: 16,
      color: colors.onPrimary,
    },
    textAction: {
      minHeight: 48,
      alignItems: 'center',
      justifyContent: 'center',
      marginTop: 8,
    },
    textActionLabel: {
      fontFamily: fonts.semibold,
      fontSize: 15,
      color: colors.primary,
      textAlign: 'center',
    },
    section: {
      color: colors.textMuted,
      fontFamily: fonts.semibold,
      fontSize: 13,
      marginBottom: 10,
      marginTop: 8,
    },
    card: {
      backgroundColor: colors.elevatedSurface,
      borderWidth: 1,
      borderColor: colors.border,
      borderRadius: 14,
      paddingHorizontal: 14,
      paddingVertical: 14,
      marginBottom: 12,
      shadowColor: '#000000',
      shadowOffset: { width: 0, height: 2 },
      shadowOpacity: 0.08,
      shadowRadius: 6,
      elevation: 2,
    },
    cardPressed: {
      opacity: 0.88,
    },
    cardTop: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      marginBottom: 8,
    },
    pill: {
      borderRadius: 20,
      paddingHorizontal: 10,
      paddingVertical: 4,
    },
    pillWorking: {
      backgroundColor: colors.paleSage,
    },
    pillUpcoming: {
      backgroundColor: 'rgba(224, 160, 58, 0.18)',
    },
    pillCompleted: {
      backgroundColor: colors.lightGreen,
    },
    pillText: {
      fontFamily: fonts.semibold,
      fontSize: 12,
    },
    pillWorkingText: {
      color: colors.primary,
    },
    pillUpcomingText: {
      color: colors.saffron,
    },
    pillCompletedText: {
      color: colors.mutedSage,
    },
    cardTitle: {
      color: colors.text,
      fontFamily: fonts.semibold,
      fontSize: 16,
      lineHeight: 22,
    },
    cardMeta: {
      marginTop: 3,
      color: colors.textMuted,
      fontFamily: fonts.body,
      fontSize: 13,
      lineHeight: 18,
    },
    progressTrack: {
      marginTop: 10,
      height: 4,
      borderRadius: 999,
      backgroundColor: colors.paleSage,
      overflow: 'hidden',
    },
    progressFill: {
      width: '62%',
      height: '100%',
      borderRadius: 999,
      backgroundColor: colors.primary,
    },
    cardBody: {
      marginTop: 8,
      color: colors.textMuted,
      fontFamily: fonts.body,
      fontSize: 13,
      lineHeight: 18,
    },
    checkRow: {
      marginTop: 12,
      flexDirection: 'row',
      alignItems: 'center',
      gap: 8,
      minHeight: 36,
    },
    checkLabel: {
      fontFamily: fonts.medium,
      fontSize: 14,
      color: colors.textMuted,
    },
    checkLabelOn: {
      color: colors.primary,
      fontFamily: fonts.semibold,
    },
  });
