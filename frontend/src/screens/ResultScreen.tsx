import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect } from '@react-navigation/native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';

import { AskAIFab } from '../components/AskAIFab';
import { KeyboardAvoidScreen } from '../components/KeyboardAvoidScreen';
import { TAB_BAR_CONTENT_HEIGHT } from '../constants/tabs';
import { getPlanJourney, getPlanWorkSteps, guessCropName } from '../data/mockPlanJourney';
import { liveTranslateList, useLanguageId } from '../hooks/useLiveCopy';
import {
  formatPlansTemplate,
  getPlansCopy,
  translateCropName,
  translateSeasonLabel,
} from '../i18n/plans';
import { getPlanById } from '../services/plan';
import type { ThemeColors } from '../theme/colors';
import { useColors, useThemedStyles } from '../theme/ThemeProvider';
import { fonts } from '../theme/typography';
import { spacing } from '../theme/spacing';
import type { FarmPlan, HomeStackParamList, PlanMilestone } from '../types';

type Props = NativeStackScreenProps<HomeStackParamList, 'Result'>;

function parseRupeeAmount(value?: string | number | null): number {
  if (typeof value === 'number' && Number.isFinite(value)) {
    return value;
  }
  if (typeof value !== 'string') {
    return 0;
  }
  const cleaned = value.replace(/[^\d.]/g, '');
  const n = Number(cleaned);
  return Number.isFinite(n) ? n : 0;
}

function formatRupee(amount: number): string {
  if (!amount) {
    return '—';
  }
  return `₹${Math.round(amount).toLocaleString('en-IN')}`;
}

function AnalyticsTile({
  label,
  value,
  styles,
}: {
  label: string;
  value: string;
  styles: ReturnType<typeof makeStyles>;
}) {
  return (
    <View style={styles.analyticTile}>
      <Text style={styles.analyticLabel}>{label}</Text>
      <Text style={styles.analyticValue} numberOfLines={2}>
        {value}
      </Text>
    </View>
  );
}

function CycleStepCard({
  step,
  index,
  total,
  styles,
}: {
  step: PlanMilestone;
  index: number;
  total: number;
  styles: ReturnType<typeof makeStyles>;
}) {
  return (
    <View style={[styles.cycleCard, index === total - 1 && styles.cycleCardLast]}>
      <View style={styles.cycleRail}>
        <View style={styles.cycleDot}>
          <Text style={styles.cycleDotText}>{index + 1}</Text>
        </View>
        {index < total - 1 ? <View style={styles.cycleLine} /> : null}
      </View>
      <View style={styles.cycleBody}>
        <View style={styles.cycleTitleRow}>
          <Text style={styles.cycleTitle}>{step.title}</Text>
          {step.budgetEstimate && step.budgetEstimate !== '—' ? (
            <Text style={styles.cycleBudget}>{step.budgetEstimate}</Text>
          ) : null}
        </View>
        {step.classification ? (
          <Text style={styles.cycleClass}>{step.classification}</Text>
        ) : null}
        {step.paragraph || step.detail ? (
          <Text style={styles.cycleDetail}>{step.paragraph || step.detail}</Text>
        ) : null}
        {step.basis ? <Text style={styles.cycleMeta}>{step.basis}</Text> : null}
        {step.stats ? <Text style={styles.cycleMeta}>{step.stats}</Text> : null}
        {step.numericalStats && step.numericalStats.length > 0 ? (
          <View style={styles.statChips}>
            {step.numericalStats.map((stat) => (
              <View key={`${step.id}-${stat.label}`} style={styles.statChip}>
                <Text style={styles.statChipLabel}>{stat.label}</Text>
                <Text style={styles.statChipValue}>
                  {stat.value}
                  {stat.unit ? ` ${stat.unit}` : ''}
                </Text>
              </View>
            ))}
          </View>
        ) : null}
      </View>
    </View>
  );
}

export function ResultScreen({ navigation, route }: Props) {
  const { planId } = route.params;
  const insets = useSafeAreaInsets();
  const colors = useColors();
  const styles = useThemedStyles(makeStyles);
  const languageId = useLanguageId() ?? 'en';
  const copy = getPlansCopy(languageId);
  const [plan, setPlan] = useState<FarmPlan | null>(null);
  const [translatedSteps, setTranslatedSteps] = useState<PlanMilestone[]>([]);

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
  const seasonLabel = plan?.season ? translateSeasonLabel(plan.season, languageId) : '';
  const journey = useMemo(() => (plan ? getPlanJourney(plan) : []), [plan]);
  const workSteps = useMemo(() => (plan ? getPlanWorkSteps(plan) : []), [plan]);
  const summaries = useMemo(() => journey.filter((step) => step.summary), [journey]);

  useEffect(() => {
    let alive = true;
    setTranslatedSteps(workSteps);
    if (!workSteps.length || languageId === 'en') {
      return () => {
        alive = false;
      };
    }
    const texts: string[] = [];
    for (const step of workSteps) {
      texts.push(
        step.title || '',
        step.classification || '',
        step.paragraph || step.detail || '',
        step.basis || '',
        step.stats || '',
      );
    }
    void liveTranslateList(texts).then((translated) => {
      if (!alive || translated.length < texts.length) {
        return;
      }
      setTranslatedSteps(
        workSteps.map((step, index) => {
          const base = index * 5;
          return {
            ...step,
            title: translated[base] || step.title,
            classification: translated[base + 1] || step.classification,
            paragraph: translated[base + 2] || step.paragraph,
            detail: translated[base + 2] || step.detail,
            basis: translated[base + 3] || step.basis,
            stats: translated[base + 4] || step.stats,
          };
        }),
      );
    });
    return () => {
      alive = false;
    };
    // Fingerprint step content so we don't retranslate on every array identity change.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [languageId, workSteps.map((s) => s.id).join('|'), plan?.id]);

  const stepBudgetTotal = useMemo(
    () => workSteps.reduce((sum, step) => sum + parseRupeeAmount(step.budgetEstimate), 0),
    [workSteps],
  );
  const estimatedTotal =
    plan?.budgetEstimate?.total && plan.budgetEstimate.total > 0
      ? plan.budgetEstimate.total
      : stepBudgetTotal;

  const availableBudget = plan?.budgetEstimate?.available_budget;
  const breakdown = plan?.budgetEstimate?.breakdown;

  const summaryMap = useMemo(() => {
    const map: Record<string, string> = {};
    for (const item of summaries) {
      if (item.value) {
        map[item.title.toLowerCase()] = item.value;
      }
    }
    return map;
  }, [summaries]);

  const displaySteps = translatedSteps.length ? translatedSteps : workSteps;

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
                {copy.resultTitle}
              </Text>
              <Text style={styles.headerSubtitle} numberOfLines={1}>
                {formatPlansTemplate(copy.seasonAnalyticsSubtitle, { crop: cropName })}
              </Text>
            </View>
            <View style={styles.headerSide} />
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
                <View style={styles.hero}>
                  <View style={styles.heroIcon}>
                    <Ionicons name="leaf" size={26} color={colors.primary} />
                  </View>
                  <Text style={styles.heroTitle}>{copy.heroTitle}</Text>
                  <Text style={styles.heroLede}>
                    {cropName}
                    {seasonLabel ? ` · ${seasonLabel}` : ''} {copy.heroLedeSuffix}
                  </Text>
                </View>

                <Text style={styles.sectionTitle}>{copy.seasonAnalytics}</Text>
                <View style={styles.analyticGrid}>
                  <AnalyticsTile
                    label={copy.stepsDoneLabel}
                    value={`${workSteps.length} / ${workSteps.length}`}
                    styles={styles}
                  />
                  <AnalyticsTile
                    label={copy.estSeasonCost}
                    value={formatRupee(estimatedTotal)}
                    styles={styles}
                  />
                  <AnalyticsTile
                    label={copy.expectedYield}
                    value={summaryMap['expected yield'] || '—'}
                    styles={styles}
                  />
                  <AnalyticsTile
                    label={copy.expectedProfit}
                    value={summaryMap.profit || '—'}
                    styles={styles}
                  />
                </View>

                {(summaryMap['total cost'] ||
                  summaryMap['expected revenue'] ||
                  availableBudget != null) && (
                  <View style={styles.summaryStrip}>
                    {summaryMap['total cost'] ? (
                      <View style={styles.summaryRow}>
                        <Text style={styles.summaryLabel}>{copy.totalCost}</Text>
                        <Text style={styles.summaryValue}>{summaryMap['total cost']}</Text>
                      </View>
                    ) : null}
                    {summaryMap['expected revenue'] ? (
                      <View style={styles.summaryRow}>
                        <Text style={styles.summaryLabel}>{copy.expectedRevenue}</Text>
                        <Text style={styles.summaryValue}>{summaryMap['expected revenue']}</Text>
                      </View>
                    ) : null}
                    {availableBudget != null ? (
                      <View style={styles.summaryRow}>
                        <Text style={styles.summaryLabel}>{copy.availableBudget}</Text>
                        <Text style={styles.summaryValue}>{formatRupee(availableBudget)}</Text>
                      </View>
                    ) : null}
                  </View>
                )}

                {breakdown ? (
                  <>
                    <Text style={styles.sectionTitle}>{copy.budgetBreakdown}</Text>
                    <View style={styles.breakdownBox}>
                      {(
                        [
                          [copy.budgetSeeds, breakdown.seeds],
                          [copy.budgetFertilizer, breakdown.fertilizer],
                          [copy.budgetIrrigation, breakdown.irrigation],
                          [copy.budgetLabour, breakdown.labour],
                          [copy.budgetPestManagement, breakdown.pestManagement],
                          [copy.budgetOther, breakdown.other],
                        ] as const
                      )
                        .filter(([, amount]) => amount != null && amount > 0)
                        .map(([label, amount]) => (
                          <View key={label} style={styles.breakdownRow}>
                            <Text style={styles.breakdownLabel}>{label}</Text>
                            <Text style={styles.breakdownValue}>{formatRupee(amount)}</Text>
                          </View>
                        ))}
                    </View>
                  </>
                ) : null}

                <Text style={styles.sectionTitle}>{copy.wholeCropCycle}</Text>
                {plan.description ? (
                  <Text style={styles.planDescription}>{plan.description}</Text>
                ) : null}

                {displaySteps.map((step, index) => (
                  <CycleStepCard
                    key={step.id}
                    step={step}
                    index={index}
                    total={displaySteps.length}
                    styles={styles}
                  />
                ))}

                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={copy.backToPlan}
                  onPress={() => navigation.navigate('PlanDetail', { planId })}
                  style={({ pressed }) => [
                    styles.secondaryBtn,
                    pressed && styles.secondaryBtnPressed,
                  ]}
                >
                  <Text style={styles.secondaryBtnText}>{copy.backToPlan}</Text>
                </Pressable>
              </>
            ) : (
              <Text style={styles.missing}>{copy.resultMissing}</Text>
            )}
          </ScrollView>
        </KeyboardAvoidScreen>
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
    hero: {
      alignItems: 'center',
      paddingVertical: 18,
      paddingHorizontal: 12,
      marginBottom: 8,
      borderRadius: 18,
      backgroundColor: colors.paleSage,
      borderWidth: 1,
      borderColor: colors.border,
    },
    heroIcon: {
      width: 52,
      height: 52,
      borderRadius: 26,
      backgroundColor: colors.surface,
      alignItems: 'center',
      justifyContent: 'center',
      marginBottom: 10,
    },
    heroTitle: {
      fontFamily: fonts.semibold,
      fontSize: 20,
      color: colors.primary,
      textAlign: 'center',
    },
    heroLede: {
      marginTop: 6,
      fontFamily: fonts.body,
      fontSize: 14,
      lineHeight: 20,
      color: colors.textMuted,
      textAlign: 'center',
    },
    sectionTitle: {
      marginTop: 18,
      marginBottom: 10,
      fontFamily: fonts.semibold,
      fontSize: 18,
      lineHeight: 24,
      color: colors.text,
    },
    analyticGrid: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      gap: 10,
    },
    analyticTile: {
      width: '47.5%',
      flexGrow: 1,
      minWidth: 140,
      borderRadius: 14,
      borderWidth: 1,
      borderColor: colors.border,
      backgroundColor: colors.surface,
      paddingHorizontal: 12,
      paddingVertical: 14,
    },
    analyticLabel: {
      fontFamily: fonts.medium,
      fontSize: 12,
      color: colors.textMuted,
      marginBottom: 6,
    },
    analyticValue: {
      fontFamily: fonts.semibold,
      fontSize: 17,
      lineHeight: 22,
      color: colors.primary,
    },
    summaryStrip: {
      marginTop: 12,
      borderRadius: 14,
      borderWidth: 1,
      borderColor: colors.border,
      backgroundColor: colors.surface,
      paddingHorizontal: 14,
      paddingVertical: 10,
      gap: 8,
    },
    summaryRow: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      gap: 12,
    },
    summaryLabel: {
      fontFamily: fonts.body,
      fontSize: 14,
      color: colors.textMuted,
    },
    summaryValue: {
      fontFamily: fonts.semibold,
      fontSize: 14,
      color: colors.text,
    },
    breakdownBox: {
      borderRadius: 14,
      borderWidth: 1,
      borderColor: colors.border,
      backgroundColor: colors.surface,
      paddingHorizontal: 14,
      paddingVertical: 10,
      gap: 8,
    },
    breakdownRow: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      gap: 12,
    },
    breakdownLabel: {
      fontFamily: fonts.body,
      fontSize: 14,
      color: colors.textMuted,
    },
    breakdownValue: {
      fontFamily: fonts.semibold,
      fontSize: 14,
      color: colors.text,
    },
    planDescription: {
      fontFamily: fonts.body,
      fontSize: 14,
      lineHeight: 20,
      color: colors.textMuted,
      marginBottom: 12,
    },
    cycleCard: {
      flexDirection: 'row',
      gap: 12,
      marginBottom: 4,
    },
    cycleCardLast: {
      marginBottom: 8,
    },
    cycleRail: {
      width: 28,
      alignItems: 'center',
    },
    cycleDot: {
      width: 28,
      height: 28,
      borderRadius: 14,
      backgroundColor: colors.primary,
      alignItems: 'center',
      justifyContent: 'center',
    },
    cycleDotText: {
      fontFamily: fonts.semibold,
      fontSize: 12,
      color: colors.onPrimary,
    },
    cycleLine: {
      flex: 1,
      width: 2,
      minHeight: 18,
      marginTop: 4,
      backgroundColor: colors.lightGreen,
    },
    cycleBody: {
      flex: 1,
      borderRadius: 14,
      borderWidth: 1,
      borderColor: colors.border,
      backgroundColor: colors.surface,
      paddingHorizontal: 12,
      paddingVertical: 12,
      marginBottom: 10,
    },
    cycleTitleRow: {
      flexDirection: 'row',
      alignItems: 'flex-start',
      justifyContent: 'space-between',
      gap: 10,
    },
    cycleTitle: {
      flex: 1,
      fontFamily: fonts.semibold,
      fontSize: 16,
      color: colors.text,
    },
    cycleBudget: {
      fontFamily: fonts.semibold,
      fontSize: 13,
      color: colors.primary,
    },
    cycleClass: {
      marginTop: 4,
      fontFamily: fonts.medium,
      fontSize: 12,
      color: colors.mutedSage,
    },
    cycleDetail: {
      marginTop: 8,
      fontFamily: fonts.body,
      fontSize: 14,
      lineHeight: 20,
      color: colors.text,
    },
    cycleMeta: {
      marginTop: 6,
      fontFamily: fonts.body,
      fontSize: 13,
      lineHeight: 18,
      color: colors.textMuted,
    },
    statChips: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      gap: 8,
      marginTop: 10,
    },
    statChip: {
      borderRadius: 10,
      backgroundColor: colors.paleSage,
      paddingHorizontal: 10,
      paddingVertical: 6,
    },
    statChipLabel: {
      fontFamily: fonts.medium,
      fontSize: 11,
      color: colors.textMuted,
    },
    statChipValue: {
      marginTop: 2,
      fontFamily: fonts.semibold,
      fontSize: 13,
      color: colors.primary,
    },
    secondaryBtn: {
      marginTop: 12,
      minHeight: 48,
      borderRadius: 14,
      borderWidth: 1,
      borderColor: colors.border,
      backgroundColor: colors.surface,
      alignItems: 'center',
      justifyContent: 'center',
    },
    secondaryBtnPressed: {
      backgroundColor: colors.paleSage,
    },
    secondaryBtnText: {
      fontFamily: fonts.semibold,
      fontSize: 15,
      color: colors.primary,
    },
    missing: {
      fontFamily: fonts.body,
      fontSize: 15,
      lineHeight: 22,
      color: colors.textMuted,
    },
  });
