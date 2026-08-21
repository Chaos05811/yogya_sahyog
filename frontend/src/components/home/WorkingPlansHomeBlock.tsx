import { Ionicons } from '@expo/vector-icons';
import { useMemo } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Svg, { G, Path } from 'react-native-svg';

import { useLanguageId } from '../../hooks/useLiveCopy';
import {
  getPlansCopy,
  translateCropName,
  translateSeasonLabel,
  type PlansCopy,
} from '../../i18n/plans';
import type { ThemeColors } from '../../theme/colors';
import { useColors, useThemedStyles } from '../../theme/ThemeProvider';
import { fonts } from '../../theme/typography';
import type { FarmPlan, FarmPlanBudgetBreakdown } from '../../types';
import {
  BREAKDOWN_ORDER,
  formatIndianCurrency,
  sumBreakdown,
} from '../../utils/financialEstimate';

function stepLabels(copy: PlansCopy): Record<keyof FarmPlanBudgetBreakdown, string> {
  return {
    seeds: copy.budgetSeeds,
    fertilizer: copy.budgetFertilizer,
    irrigation: copy.budgetIrrigation,
    labour: copy.budgetLabour,
    pestManagement: copy.budgetPestCare,
    other: copy.budgetOther,
  };
}

/** Map budget categories onto crop-journey progress order. */
const PROGRESS_HINTS: Record<keyof FarmPlanBudgetBreakdown, string[]> = {
  seeds: ['seed', 'sowing', 'crop', 'land'],
  fertilizer: ['fertilizer'],
  irrigation: ['irrigation', 'weeding'],
  labour: ['labour', 'machinery'],
  pestManagement: ['pesticide', 'pest'],
  other: ['harvest', 'post', 'transport'],
};

const SIZE = 148;
const RADIUS = SIZE / 2 - 4;
const CENTER = SIZE / 2;
const UPCOMING_COLOR = '#B7C0C8';

function chartColors(colors: ThemeColors): Record<keyof FarmPlanBudgetBreakdown, string> {
  return {
    seeds: colors.primary,
    fertilizer: '#1B4F72',
    irrigation: colors.secondary,
    labour: '#2874A6',
    pestManagement: '#5DADE2',
    other: colors.mutedSage,
  };
}

function polar(cx: number, cy: number, r: number, angleDeg: number) {
  const rad = ((angleDeg - 90) * Math.PI) / 180;
  return { x: cx + r * Math.cos(rad), y: cy + r * Math.sin(rad) };
}

/** Filled pie wedge from center. */
function describeSlice(startAngle: number, endAngle: number): string {
  const sweep = endAngle - startAngle;
  if (sweep >= 359.9) {
    const top = polar(CENTER, CENTER, RADIUS, 0);
    const bottom = polar(CENTER, CENTER, RADIUS, 180);
    return [
      `M ${top.x} ${top.y}`,
      `A ${RADIUS} ${RADIUS} 0 1 1 ${bottom.x} ${bottom.y}`,
      `A ${RADIUS} ${RADIUS} 0 1 1 ${top.x} ${top.y}`,
      'Z',
    ].join(' ');
  }
  const start = polar(CENTER, CENTER, RADIUS, startAngle);
  const end = polar(CENTER, CENTER, RADIUS, endAngle);
  const largeArc = sweep > 180 ? 1 : 0;
  return [
    `M ${CENTER} ${CENTER}`,
    `L ${start.x} ${start.y}`,
    `A ${RADIUS} ${RADIUS} 0 ${largeArc} 1 ${end.x} ${end.y}`,
    'Z',
  ].join(' ');
}

function fallbackBreakdown(total: number): FarmPlanBudgetBreakdown {
  const seeds = Math.round(total * 0.1);
  const fertilizer = Math.round(total * 0.22);
  const irrigation = Math.round(total * 0.12);
  const labour = Math.round(total * 0.38);
  const pestManagement = Math.round(total * 0.1);
  const other = Math.max(0, total - seeds - fertilizer - irrigation - labour - pestManagement);
  return { seeds, fertilizer, irrigation, labour, pestManagement, other };
}

function resolveBudget(plan: FarmPlan): {
  breakdown: FarmPlanBudgetBreakdown;
  total: number;
} {
  const fromEstimate = plan.budgetEstimate?.breakdown;
  const estimateTotal = Number(plan.budgetEstimate?.total);
  if (fromEstimate && sumBreakdown(fromEstimate) > 0) {
    return {
      breakdown: fromEstimate,
      total:
        Number.isFinite(estimateTotal) && estimateTotal > 0
          ? estimateTotal
          : sumBreakdown(fromEstimate),
    };
  }
  const budgetNum = Number(plan.budget);
  const total =
    Number.isFinite(estimateTotal) && estimateTotal > 0
      ? estimateTotal
      : Number.isFinite(budgetNum) && budgetNum > 0
        ? budgetNum
        : 50000;
  return { breakdown: fallbackBreakdown(total), total };
}

function completedCategoryCount(plan: FarmPlan): number {
  const progress = plan.stageProgress;
  const steps = progress?.steps ?? [];
  const done = Number(progress?.done_count) || 0;
  if (steps.length > 0 && done > 0) {
    const ratio = Math.min(1, done / steps.length);
    // Keep at least 2 upcoming slices visible.
    const completed = Math.floor(ratio * BREAKDOWN_ORDER.length);
    return Math.max(1, Math.min(BREAKDOWN_ORDER.length - 2, completed));
  }

  const current = String(progress?.current_step || '').toLowerCase();
  if (current) {
    let count = 0;
    for (const key of BREAKDOWN_ORDER) {
      const hints = PROGRESS_HINTS[key];
      const matched = hints.some((hint) => current.includes(hint));
      count += 1;
      if (matched) {
        return Math.max(1, Math.min(BREAKDOWN_ORDER.length - 2, count));
      }
    }
  }

  // Default: seeds + fertilizer done; rest upcoming.
  return 2;
}

type WorkingPlanBudgetCardProps = {
  plan: FarmPlan;
  onPress: () => void;
};

export function WorkingPlanBudgetCard({ plan, onPress }: WorkingPlanBudgetCardProps) {
  const colors = useColors();
  const styles = useThemedStyles(makeStyles);
  const languageId = useLanguageId() ?? 'en';
  const copy = getPlansCopy(languageId);
  const labels = useMemo(() => stepLabels(copy), [languageId]);
  const palette = chartColors(colors);
  const cropName =
    translateCropName(plan.cropName?.trim() || plan.title, languageId) || plan.title;
  const seasonLabel = plan.season ? translateSeasonLabel(plan.season, languageId) : '';
  const { breakdown, total } = useMemo(() => resolveBudget(plan), [plan]);
  const completedCount = useMemo(() => completedCategoryCount(plan), [plan]);

  const slices = useMemo(() => {
    const sum = sumBreakdown(breakdown) || 1;
    return BREAKDOWN_ORDER.map((key, index) => {
      const amount = breakdown[key];
      const upcoming = index >= completedCount;
      return {
        key,
        label: labels[key],
        amount,
        percent: (amount / sum) * 100,
        upcoming,
        color: upcoming ? UPCOMING_COLOR : palette[key],
      };
    }).filter((slice) => slice.amount > 0);
  }, [breakdown, completedCount, labels, palette]);

  const wedges = useMemo(() => {
    let angle = 0;
    return slices.map((slice) => {
      const sweep = Math.min(359.9, (slice.percent / 100) * 359.9);
      const start = angle;
      const end = angle + sweep;
      angle = end;
      return {
        ...slice,
        path: describeSlice(start, end),
      };
    });
  }, [slices]);

  const upcomingCount = slices.filter((slice) => slice.upcoming).length;

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${cropName} ${copy.currentlyWorking}, ${copy.totalBudget} ${formatIndianCurrency(total)}`}
      onPress={onPress}
      style={({ pressed }) => [styles.card, pressed && styles.cardPressed]}
    >
      <View style={styles.cardHeader}>
        <View style={styles.headerCopy}>
          <Text style={styles.kicker}>{copy.currentlyWorking}</Text>
          <Text style={styles.cropName} numberOfLines={1}>
            {cropName}
          </Text>
          {seasonLabel ? (
            <Text style={styles.season} numberOfLines={1}>
              {seasonLabel}
            </Text>
          ) : null}
        </View>
        <Ionicons name="chevron-forward" size={18} color={colors.primary} />
      </View>

      <View style={styles.body}>
        <View style={styles.chartBox}>
          <Svg width={SIZE} height={SIZE}>
            <G>
              {wedges.map((slice) => (
                <Path key={slice.key} d={slice.path} fill={slice.color} stroke={colors.surface} strokeWidth={1.5} />
              ))}
            </G>
          </Svg>
        </View>

        <View style={styles.legend}>
          {slices.map((slice) => (
            <View key={slice.key} style={styles.legendRow}>
              <View style={[styles.swatch, { backgroundColor: slice.color }]} />
              <Text
                style={[styles.legendLabel, slice.upcoming && styles.legendUpcoming]}
                numberOfLines={1}
              >
                {slice.label}
                {slice.upcoming ? ` · ${copy.upcomingSuffix}` : ''}
              </Text>
              <Text style={styles.legendAmount}>{formatIndianCurrency(slice.amount)}</Text>
            </View>
          ))}
          {upcomingCount > 0 ? (
            <Text style={styles.upcomingNote}>{copy.greySlicesNote}</Text>
          ) : null}
        </View>
      </View>

      <View style={styles.totalRow}>
        <Text style={styles.totalLabel}>{copy.totalBudget}</Text>
        <Text style={styles.totalValue}>{formatIndianCurrency(total)}</Text>
      </View>
    </Pressable>
  );
}

type WorkingPlansHomeBlockProps = {
  plans: FarmPlan[];
  onOpenPlan: (planId: string) => void;
};

export function WorkingPlansHomeBlock({ plans, onOpenPlan }: WorkingPlansHomeBlockProps) {
  const styles = useThemedStyles(makeStyles);
  const languageId = useLanguageId() ?? 'en';
  const copy = getPlansCopy(languageId);
  if (plans.length === 0) {
    return null;
  }

  return (
    <View style={styles.block}>
      <Text style={styles.blockTitle}>{copy.homeBlockTitle}</Text>
      <Text style={styles.blockLede}>{copy.homeBlockLede}</Text>
      {plans.map((plan) => (
        <WorkingPlanBudgetCard
          key={plan.id}
          plan={plan}
          onPress={() => onOpenPlan(plan.id)}
        />
      ))}
    </View>
  );
}

const makeStyles = (colors: ThemeColors) =>
  StyleSheet.create({
    block: {
      gap: 12,
    },
    blockTitle: {
      fontFamily: fonts.semibold,
      fontSize: 18,
      lineHeight: 24,
      color: colors.text,
    },
    blockLede: {
      fontFamily: fonts.body,
      fontSize: 13,
      lineHeight: 18,
      color: colors.textMuted,
      marginTop: -4,
      marginBottom: 2,
    },
    card: {
      backgroundColor: colors.surface,
      borderWidth: 1,
      borderColor: colors.border,
      borderRadius: 18,
      paddingHorizontal: 14,
      paddingVertical: 14,
    },
    cardPressed: {
      opacity: 0.9,
    },
    cardHeader: {
      flexDirection: 'row',
      alignItems: 'flex-start',
      justifyContent: 'space-between',
      gap: 8,
      marginBottom: 12,
    },
    headerCopy: {
      flex: 1,
      minWidth: 0,
    },
    kicker: {
      fontFamily: fonts.medium,
      fontSize: 12,
      color: colors.primary,
    },
    cropName: {
      marginTop: 2,
      fontFamily: fonts.semibold,
      fontSize: 20,
      lineHeight: 26,
      color: colors.text,
    },
    season: {
      marginTop: 2,
      fontFamily: fonts.body,
      fontSize: 13,
      lineHeight: 18,
      color: colors.textMuted,
    },
    body: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 12,
    },
    chartBox: {
      width: SIZE,
      height: SIZE,
      flexShrink: 0,
    },
    legend: {
      flex: 1,
      minWidth: 0,
      gap: 6,
    },
    legendRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 6,
    },
    swatch: {
      width: 8,
      height: 8,
      borderRadius: 4,
      flexShrink: 0,
    },
    legendLabel: {
      flex: 1,
      minWidth: 0,
      fontFamily: fonts.medium,
      fontSize: 12,
      color: colors.text,
    },
    legendUpcoming: {
      color: colors.textMuted,
    },
    legendAmount: {
      fontFamily: fonts.semibold,
      fontSize: 11,
      color: colors.textMuted,
    },
    upcomingNote: {
      marginTop: 4,
      fontFamily: fonts.body,
      fontSize: 11,
      lineHeight: 15,
      color: colors.textMuted,
    },
    totalRow: {
      marginTop: 14,
      paddingTop: 12,
      borderTopWidth: 1,
      borderTopColor: colors.border,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
    },
    totalLabel: {
      fontFamily: fonts.medium,
      fontSize: 14,
      color: colors.textMuted,
    },
    totalValue: {
      fontFamily: fonts.bold,
      fontSize: 17,
      color: colors.primary,
    },
  });
