import { Ionicons } from '@expo/vector-icons';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';

import { CostBreakdownChart } from '../components/financial/CostBreakdownChart';
import { AskAIFab } from '../components/AskAIFab';
import { PrimaryButton } from '../components/PrimaryButton';
import { QuickHelpPageHeader } from '../components/quick-help/QuickHelpPageHeader';
import { TAB_BAR_CONTENT_HEIGHT } from '../constants/tabs';
import { getSessionUser } from '../services/firebaseAuth';
import type { ThemeColors } from '../theme/colors';
import { spacing } from '../theme/spacing';
import { useColors, useThemedStyles } from '../theme/ThemeProvider';
import { fonts } from '../theme/typography';
import type { HomeStackParamList } from '../types';
import type { AffordabilityStatus, CropCostBreakdown, LandUnit } from '../types/financial';
import { BREAKDOWN_ORDER, formatIndianCurrency } from '../utils/financialEstimate';

type Props = NativeStackScreenProps<HomeStackParamList, 'FinancialEstimate'>;

const CATEGORY_LABELS: Record<keyof CropCostBreakdown, string> = {
  seeds: 'Seeds',
  fertilizer: 'Fertilizer',
  irrigation: 'Irrigation',
  labour: 'Labour',
  pestManagement: 'Pest management',
  other: 'Other',
};

const CATEGORY_ICONS: Record<keyof CropCostBreakdown, keyof typeof Ionicons.glyphMap> = {
  seeds: 'nutrition-outline',
  fertilizer: 'flask-outline',
  irrigation: 'water-outline',
  labour: 'people-outline',
  pestManagement: 'bug-outline',
  other: 'cube-outline',
};

const CATEGORY_NOTES: Record<keyof CropCostBreakdown, string> = {
  seeds: 'Includes estimated seed purchase and basic seed treatment.',
  fertilizer: 'Includes estimated basal and top-dress fertilizer.',
  irrigation: 'Includes estimated water, pumping and irrigation work.',
  labour: 'Includes estimated field operations and hired labour.',
  pestManagement: 'Includes estimated pest and disease protection.',
  other: 'Includes estimated transport, tools and miscellaneous costs.',
};

function formatAreaLabel(area: number, unit: LandUnit): string {
  const rounded = Number.isInteger(area) ? String(area) : String(area);
  if (unit === 'hectare') {
    return `${rounded} ${area === 1 ? 'hectare' : 'hectares'}`;
  }
  return `${rounded} ${area === 1 ? 'acre' : 'acres'}`;
}

function statusCopy(
  status: AffordabilityStatus,
  difference: number,
): { label: string; message: string } {
  if (status === 'shortfall') {
    return {
      label: 'Shortfall',
      message: `Your current budget may fall short by approximately ${formatIndianCurrency(Math.abs(difference))}.`,
    };
  }
  if (status === 'manageable') {
    return {
      label: 'Manageable',
      message: `Your available budget covers this estimate with approximately ${formatIndianCurrency(difference)} remaining.`,
    };
  }
  return {
    label: 'Comfortable',
    message: `Your available budget covers this estimate with approximately ${formatIndianCurrency(difference)} remaining.`,
  };
}

export function FinancialEstimateScreen({ navigation, route }: Props) {
  const insets = useSafeAreaInsets();
  const colors = useColors();
  const styles = useThemedStyles(makeStyles);
  const { estimate, draft } = route.params;
  const [openRow, setOpenRow] = useState<keyof CropCostBreakdown | null>(null);
  const copy = statusCopy(estimate.status, estimate.difference);
  const isShortfall = estimate.status === 'shortfall';
  const coverageVisual = Math.min(100, estimate.coveragePercent);
  const usedShare =
    estimate.budget <= 0 ? 100 : Math.min(100, (estimate.total / estimate.budget) * 100);

  async function openSchemes() {
    const user = await getSessionUser();
    navigation.navigate('GovernmentSchemes', {
      cropId: estimate.cropId,
      cropName: estimate.cropName,
      areaAcres: estimate.areaAcres,
      estimatedCost: estimate.total,
      budget: estimate.budget,
      shortfall: isShortfall ? Math.abs(estimate.difference) : 0,
      placeName: user?.placeName,
      source: 'financial-support',
    });
  }

  return (
    <View style={styles.screen}>
      <SafeAreaView style={styles.safe} edges={['top']}>
        <QuickHelpPageHeader
          title="Your Cost Estimate"
          subtitle="See where your farming budget may be spent."
          icon={<Ionicons name="pie-chart-outline" size={22} color={colors.primary} />}
          onBack={() => navigation.goBack()}
        />
        <Text style={styles.step}>Step 2 of 2</Text>
        <Text style={styles.cropLine}>
          {estimate.cropName} • {formatAreaLabel(estimate.areaInput, estimate.unit)}
        </Text>

        <ScrollView
          contentContainerStyle={[
            styles.content,
            { paddingBottom: Math.max(insets.bottom, 16) + TAB_BAR_CONTENT_HEIGHT + 16 },
          ]}
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.summary}>
            <Text style={styles.summaryLabel}>Estimated cultivation cost</Text>
            <Text style={styles.summaryTotal}>{formatIndianCurrency(estimate.total)}</Text>
            <View style={styles.hairline} />
            <View style={styles.summaryRow}>
              <Text style={styles.summaryMuted}>Available budget</Text>
              <Text style={styles.summaryValue}>{formatIndianCurrency(estimate.budget)}</Text>
            </View>
            <View style={styles.hairline} />
            <View style={styles.summaryRow}>
              <Text style={styles.summaryMuted}>Difference</Text>
              <Text style={styles.summaryValue}>
                {isShortfall
                  ? `${formatIndianCurrency(Math.abs(estimate.difference))} shortfall`
                  : `${formatIndianCurrency(estimate.difference)} remaining`}
              </Text>
            </View>
            <View
              style={[
                styles.statusPill,
                estimate.status === 'comfortable' && styles.statusComfortable,
                estimate.status === 'manageable' && styles.statusManageable,
                estimate.status === 'shortfall' && styles.statusShortfall,
              ]}
            >
              <Text
                style={[
                  styles.statusText,
                  estimate.status === 'comfortable' && styles.statusComfortableText,
                  estimate.status === 'manageable' && styles.statusManageableText,
                  estimate.status === 'shortfall' && styles.statusShortfallText,
                ]}
              >
                {copy.label}
              </Text>
            </View>
            <Text style={styles.statusMessage}>{copy.message}</Text>
          </View>

          <CostBreakdownChart
            breakdown={estimate.breakdown}
            percentages={estimate.percentages}
            total={estimate.total}
            labels={CATEGORY_LABELS}
          />

          <View
            accessibilityLabel="Budget coverage percentage"
            style={styles.coverageBlock}
          >
            <View style={styles.summaryRow}>
              <Text style={styles.coverageCaption}>Available budget</Text>
              <Text style={styles.coverageValue}>{formatIndianCurrency(estimate.budget)}</Text>
            </View>
            <View style={styles.summaryRow}>
              <Text style={styles.coverageCaption}>Estimated cost</Text>
              <Text style={styles.coverageValue}>{formatIndianCurrency(estimate.total)}</Text>
            </View>
            <View style={styles.track}>
              {isShortfall ? (
                <>
                  <View style={[styles.trackGreen, { width: `${coverageVisual}%` }]} />
                  <View style={styles.trackOrange} />
                </>
              ) : (
                <>
                  <View style={[styles.trackGreen, { width: `${usedShare}%` }]} />
                  <View style={styles.trackSage} />
                </>
              )}
            </View>
            <Text style={styles.coverageLabel}>
              Budget coverage: {estimate.coveragePercent.toFixed(1)}%
            </Text>
          </View>

          <Text style={styles.sectionTitle}>Where your money may go</Text>
          {BREAKDOWN_ORDER.map((key) => {
            const open = openRow === key;
            return (
              <Pressable
                key={key}
                accessibilityRole="button"
                accessibilityState={{ expanded: open }}
                onPress={() => setOpenRow(open ? null : key)}
                style={styles.detailRow}
              >
                <View style={styles.detailTop}>
                  <Ionicons name={CATEGORY_ICONS[key]} size={18} color={colors.primary} />
                  <Text style={styles.detailLabel}>{CATEGORY_LABELS[key]}</Text>
                  <Text style={styles.detailPercent}>{estimate.percentages[key].toFixed(1)}%</Text>
                  <Text style={styles.detailAmount}>
                    {formatIndianCurrency(estimate.breakdown[key])}
                  </Text>
                  <Ionicons
                    name={open ? 'chevron-up' : 'chevron-down'}
                    size={16}
                    color={colors.textMuted}
                  />
                </View>
                {open ? <Text style={styles.detailNote}>{CATEGORY_NOTES[key]}</Text> : null}
              </Pressable>
            );
          })}

          <View style={styles.support}>
            <Text style={styles.supportTitle}>
              {isShortfall
                ? 'Need help covering the remaining cost?'
                : 'Check available support'}
            </Text>
            <Text style={styles.supportBody}>
              {isShortfall
                ? 'Explore government schemes, subsidies and financial support that may match your farm.'
                : 'You may still qualify for insurance, subsidies or crop-related assistance.'}
            </Text>
            <PrimaryButton
              label={isShortfall ? 'Explore Government Schemes' : 'View Government Schemes'}
              accessibilityLabel="Explore government schemes"
              onPress={() => {
                void openSchemes();
              }}
            />
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Adjust answers"
              onPress={() => navigation.navigate('FinancialSupport', { draft })}
              style={styles.secondaryBtn}
            >
              <Text style={styles.secondaryText}>Adjust my answers</Text>
            </Pressable>
          </View>

          <Text style={styles.notice}>
            This is an indicative estimate from the farm budget model using your saved location,
            local weather, soil/groundwater context and a recommended fertilizer plan. Actual costs
            vary by input prices and farming practices.
          </Text>
          <Text style={styles.basis}>Estimate basis: {estimate.sourceLabel}</Text>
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
      backgroundColor: colors.ivory,
    },
    safe: {
      flex: 1,
    },
    step: {
      fontFamily: fonts.medium,
      fontSize: 13,
      color: colors.textMuted,
      paddingHorizontal: spacing.screen,
    },
    cropLine: {
      fontFamily: fonts.medium,
      fontSize: 14,
      color: colors.textMuted,
      paddingHorizontal: spacing.screen,
      marginTop: 2,
    },
    content: {
      paddingHorizontal: spacing.screen,
      paddingTop: spacing.md,
    },
    summary: {
      marginBottom: spacing.lg,
    },
    summaryLabel: {
      fontFamily: fonts.medium,
      fontSize: 14,
      color: colors.textMuted,
    },
    summaryTotal: {
      fontFamily: fonts.bold,
      fontSize: 32,
      color: colors.primary,
      marginTop: 4,
      marginBottom: 12,
    },
    hairline: {
      height: StyleSheet.hairlineWidth,
      backgroundColor: colors.border,
      marginVertical: 10,
    },
    summaryRow: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      gap: 12,
    },
    summaryMuted: {
      fontFamily: fonts.body,
      fontSize: 15,
      color: colors.textMuted,
    },
    summaryValue: {
      fontFamily: fonts.semibold,
      fontSize: 15,
      color: colors.text,
    },
    statusPill: {
      alignSelf: 'flex-start',
      marginTop: 14,
      borderRadius: 999,
      paddingHorizontal: 12,
      minHeight: 28,
      justifyContent: 'center',
    },
    statusComfortable: {
      backgroundColor: colors.lightGreen,
    },
    statusManageable: {
      backgroundColor: '#F4E6C8',
    },
    statusShortfall: {
      backgroundColor: '#F6E0D4',
    },
    statusText: {
      fontFamily: fonts.semibold,
      fontSize: 13,
    },
    statusComfortableText: {
      color: colors.primary,
    },
    statusManageableText: {
      color: '#8A6420',
    },
    statusShortfallText: {
      color: '#A3542A',
    },
    statusMessage: {
      marginTop: 10,
      fontFamily: fonts.body,
      fontSize: 15,
      lineHeight: 22,
      color: colors.text,
    },
    coverageBlock: {
      marginTop: spacing.lg,
      marginBottom: spacing.lg,
    },
    coverageCaption: {
      fontFamily: fonts.body,
      fontSize: 14,
      color: colors.textMuted,
      marginBottom: 4,
    },
    coverageValue: {
      fontFamily: fonts.semibold,
      fontSize: 14,
      color: colors.text,
    },
    track: {
      marginTop: 12,
      height: 12,
      borderRadius: 999,
      backgroundColor: colors.chipBg,
      overflow: 'hidden',
      flexDirection: 'row',
    },
    trackGreen: {
      height: 12,
      backgroundColor: colors.secondary,
    },
    trackOrange: {
      flex: 1,
      height: 12,
      backgroundColor: '#C47A3A',
    },
    trackSage: {
      flex: 1,
      height: 12,
      backgroundColor: colors.paleSage,
    },
    coverageLabel: {
      marginTop: 8,
      fontFamily: fonts.semibold,
      fontSize: 14,
      color: colors.primary,
    },
    sectionTitle: {
      fontFamily: fonts.semibold,
      fontSize: 17,
      color: colors.primary,
      marginBottom: 8,
    },
    detailRow: {
      minHeight: 52,
      paddingVertical: 10,
      borderBottomWidth: StyleSheet.hairlineWidth,
      borderBottomColor: colors.border,
    },
    detailTop: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 8,
    },
    detailLabel: {
      flex: 1,
      fontFamily: fonts.medium,
      fontSize: 15,
      color: colors.text,
    },
    detailPercent: {
      fontFamily: fonts.medium,
      fontSize: 13,
      color: colors.textMuted,
      width: 48,
      textAlign: 'right',
    },
    detailAmount: {
      fontFamily: fonts.semibold,
      fontSize: 14,
      color: colors.text,
      minWidth: 78,
      textAlign: 'right',
    },
    detailNote: {
      marginTop: 8,
      marginLeft: 26,
      fontFamily: fonts.body,
      fontSize: 13,
      lineHeight: 19,
      color: colors.textMuted,
    },
    support: {
      marginTop: spacing.lg,
      paddingTop: spacing.md,
      paddingBottom: spacing.md,
      borderTopWidth: StyleSheet.hairlineWidth,
      borderTopColor: colors.border,
    },
    supportTitle: {
      fontFamily: fonts.semibold,
      fontSize: 18,
      color: colors.primary,
      marginBottom: 8,
    },
    supportBody: {
      fontFamily: fonts.body,
      fontSize: 15,
      lineHeight: 22,
      color: colors.text,
      marginBottom: spacing.md,
    },
    secondaryBtn: {
      minHeight: 44,
      alignItems: 'center',
      justifyContent: 'center',
      marginTop: 8,
    },
    secondaryText: {
      fontFamily: fonts.semibold,
      fontSize: 16,
      color: colors.primary,
    },
    notice: {
      marginTop: spacing.md,
      fontFamily: fonts.body,
      fontSize: 13,
      lineHeight: 19,
      color: colors.textMuted,
    },
    basis: {
      marginTop: 8,
      fontFamily: fonts.medium,
      fontSize: 13,
      color: colors.textMuted,
    },
  });
