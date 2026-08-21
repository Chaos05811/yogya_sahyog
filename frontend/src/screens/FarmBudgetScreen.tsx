import { Ionicons } from '@expo/vector-icons';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useCallback, useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Svg, { Circle, G } from 'react-native-svg';
import { useFocusEffect } from '@react-navigation/native';

import { getProfileHubCopy } from '../i18n/profileHub';
import { getCurrentPlan } from '../services/plan';
import { getLanguageId } from '../services/userStore';
import type { ThemeColors } from '../theme/colors';
import { useColors, useThemedStyles } from '../theme/ThemeProvider';
import { fonts } from '../theme/typography';
import { spacing } from '../theme/spacing';
import type { ProfileStackParamList } from '../types';

type Props = NativeStackScreenProps<ProfileStackParamList, 'FarmBudget'>;

type Slice = { key: string; label: string; value: number; color: string };

function formatRupee(value: number): string {
  return `₹${Math.round(value).toLocaleString('en-IN')}`;
}

function BudgetPie({ slices, size = 180 }: { slices: Slice[]; size?: number }) {
  const total = slices.reduce((sum, slice) => sum + slice.value, 0) || 1;
  const stroke = 28;
  const radius = (size - stroke) / 2;
  const circumference = 2 * Math.PI * radius;
  let offset = 0;

  return (
    <Svg width={size} height={size}>
      <G rotation={-90} origin={`${size / 2}, ${size / 2}`}>
        <Circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          stroke="#E5EDE2"
          strokeWidth={stroke}
          fill="none"
        />
        {slices.map((slice) => {
          const length = (slice.value / total) * circumference;
          const circle = (
            <Circle
              key={slice.key}
              cx={size / 2}
              cy={size / 2}
              r={radius}
              stroke={slice.color}
              strokeWidth={stroke}
              fill="none"
              strokeDasharray={`${length} ${circumference - length}`}
              strokeDashoffset={-offset}
              strokeLinecap="butt"
            />
          );
          offset += length;
          return circle;
        })}
      </G>
    </Svg>
  );
}

export function FarmBudgetScreen({ navigation }: Props) {
  const colors = useColors();
  const styles = useThemedStyles(makeStyles);
  const [languageId, setLanguageId] = useState('en');
  const [slices, setSlices] = useState<Slice[]>([]);
  const [total, setTotal] = useState(0);
  const [available, setAvailable] = useState(0);
  const hub = getProfileHubCopy(languageId);

  useFocusEffect(
    useCallback(() => {
      let active = true;
      (async () => {
        const [lang, plan] = await Promise.all([getLanguageId(), getCurrentPlan()]);
        if (!active) return;
        setLanguageId(lang);
        const nextHub = getProfileHubCopy(lang);
        const breakdown = plan?.budgetEstimate?.breakdown;
        const planTotal =
          plan?.budgetEstimate?.total ??
          (typeof plan?.budget === 'number' ? plan.budget : Number(plan?.budget) || 0);
        const avail = plan?.budgetEstimate?.available_budget ?? planTotal;

        if (breakdown) {
          const nextSlices: Slice[] = [
            { key: 'seeds', label: nextHub.budgetSeeds, value: breakdown.seeds || 0, color: '#075B20' },
            {
              key: 'fertilizer',
              label: nextHub.budgetFertilizer,
              value: breakdown.fertilizer || 0,
              color: '#2E7D32',
            },
            {
              key: 'irrigation',
              label: nextHub.budgetIrrigation,
              value: breakdown.irrigation || 0,
              color: '#4CAF50',
            },
            { key: 'labour', label: nextHub.budgetLabour, value: breakdown.labour || 0, color: '#81C784' },
            {
              key: 'pest',
              label: nextHub.budgetPest,
              value: breakdown.pestManagement || 0,
              color: '#D98A24',
            },
            { key: 'other', label: nextHub.budgetOther, value: breakdown.other || 0, color: '#A5D6A7' },
          ].filter((slice) => slice.value > 0);
          setSlices(nextSlices);
          setTotal(planTotal || nextSlices.reduce((sum, s) => sum + s.value, 0));
          setAvailable(avail || 0);
        } else if (planTotal > 0) {
          setSlices([
            { key: 'spent', label: nextHub.budgetSpent, value: Math.max(planTotal - avail, 0) || planTotal * 0.45, color: '#075B20' },
            { key: 'remain', label: nextHub.budgetRemaining, value: avail || planTotal * 0.55, color: '#A5D6A7' },
          ]);
          setTotal(planTotal);
          setAvailable(avail || planTotal * 0.55);
        } else {
          setSlices([]);
          setTotal(0);
          setAvailable(0);
        }
      })();
      return () => {
        active = false;
      };
    }, []),
  );

  const spent = useMemo(() => Math.max(total - available, 0), [total, available]);

  return (
    <View style={styles.screen}>
      <SafeAreaView style={styles.safe} edges={['top']}>
        <View style={styles.topBar}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={hub.back}
            onPress={() => navigation.goBack()}
            style={styles.iconBtn}
          >
            <Ionicons name="chevron-back" size={22} color={colors.primary} />
          </Pressable>
          <Text style={styles.topTitle}>{hub.budgetTitle}</Text>
          <View style={styles.sideSpacer} />
        </View>

        <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
          {slices.length === 0 ? (
            <Text style={styles.empty}>{hub.budgetEmpty}</Text>
          ) : (
            <>
              <View style={styles.pieWrap}>
                <BudgetPie slices={slices} />
              </View>

              <View style={styles.statsRow}>
                <View style={styles.stat}>
                  <Text style={styles.statLabel}>{hub.budgetTotal}</Text>
                  <Text style={styles.statValue}>{formatRupee(total)}</Text>
                </View>
                <View style={styles.stat}>
                  <Text style={styles.statLabel}>{hub.budgetSpent}</Text>
                  <Text style={styles.statValue}>{formatRupee(spent)}</Text>
                </View>
                <View style={styles.stat}>
                  <Text style={styles.statLabel}>{hub.budgetRemaining}</Text>
                  <Text style={styles.statValue}>{formatRupee(available)}</Text>
                </View>
              </View>

              {slices.map((slice) => (
                <View key={slice.key} style={styles.legendRow}>
                  <View style={[styles.dot, { backgroundColor: slice.color }]} />
                  <Text style={styles.legendLabel}>{slice.label}</Text>
                  <Text style={styles.legendValue}>{formatRupee(slice.value)}</Text>
                </View>
              ))}
            </>
          )}
        </ScrollView>
      </SafeAreaView>
    </View>
  );
}

const makeStyles = (colors: ThemeColors) =>
  StyleSheet.create({
    screen: { flex: 1, backgroundColor: colors.background },
    safe: { flex: 1 },
    topBar: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      paddingHorizontal: spacing.screen,
      paddingTop: spacing.md,
      paddingBottom: spacing.sm,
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
    sideSpacer: {
      width: 44,
      height: 44,
    },
    topTitle: {
      color: colors.primary,
      fontFamily: fonts.semibold,
      fontSize: 17,
    },
    content: {
      paddingHorizontal: spacing.screen,
      paddingTop: spacing.md,
      paddingBottom: spacing.xxl,
    },
    empty: {
      color: colors.textMuted,
      fontFamily: fonts.body,
      fontSize: 15,
      lineHeight: 22,
      marginTop: spacing.lg,
    },
    pieWrap: {
      alignItems: 'center',
      marginVertical: spacing.lg,
    },
    statsRow: {
      flexDirection: 'row',
      gap: spacing.sm,
      marginBottom: spacing.lg,
    },
    stat: {
      flex: 1,
      backgroundColor: colors.surface,
      borderWidth: 1,
      borderColor: colors.border,
      borderRadius: 14,
      padding: spacing.compact,
    },
    statLabel: {
      color: colors.textMuted,
      fontFamily: fonts.body,
      fontSize: 11,
      marginBottom: 4,
    },
    statValue: {
      color: colors.text,
      fontFamily: fonts.bold,
      fontSize: 14,
    },
    legendRow: {
      flexDirection: 'row',
      alignItems: 'center',
      backgroundColor: colors.surface,
      borderWidth: 1,
      borderColor: colors.border,
      borderRadius: 14,
      paddingHorizontal: spacing.card,
      paddingVertical: spacing.md,
      marginBottom: spacing.sm,
      gap: 10,
    },
    dot: {
      width: 12,
      height: 12,
      borderRadius: 6,
    },
    legendLabel: {
      flex: 1,
      color: colors.text,
      fontFamily: fonts.medium,
      fontSize: 15,
    },
    legendValue: {
      color: colors.primary,
      fontFamily: fonts.semibold,
      fontSize: 15,
    },
  });
