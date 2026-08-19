import { Ionicons } from '@expo/vector-icons';
import { StyleSheet, Text, View } from 'react-native';

import type { ThemeColors } from '../../theme/colors';
import { useColors, useThemedStyles } from '../../theme/ThemeProvider';
import { fonts } from '../../theme/typography';
import type { PlanMilestone, PlanMilestoneStatus } from '../../types';

const ICONS: Record<string, keyof typeof Ionicons.glyphMap> = {
  crop: 'leaf-outline',
  'land-preparation': 'trail-sign-outline',
  seed: 'flower-outline',
  'seed-treatment': 'flask-outline',
  sowing: 'enter-outline',
  fertilizer: 'beaker-outline',
  irrigation: 'water-outline',
  weeding: 'cut-outline',
  pesticides: 'bug-outline',
  labour: 'people-outline',
  machinery: 'cog-outline',
  harvesting: 'basket-outline',
  'post-harvest': 'cube-outline',
  transport: 'car-outline',
  'total-cost': 'calculator-outline',
  'expected-yield': 'stats-chart-outline',
  'expected-revenue': 'cash-outline',
  profit: 'trending-up-outline',
};

type PlanMilestoneFlowProps = {
  milestones: PlanMilestone[];
};

export function PlanMilestoneFlow({ milestones }: PlanMilestoneFlowProps) {
  const colors = useColors();
  const styles = useThemedStyles(makeStyles);

  return (
    <View style={styles.list}>
      {milestones.map((item, index) => {
        const last = index === milestones.length - 1;
        const next = milestones[index + 1];
        const lineColor = connectorColor(item.status, next?.status, colors);
        return (
          <View key={item.id} style={styles.row}>
            <View style={styles.rail}>
              <View
                style={[
                  styles.node,
                  item.status === 'done' && styles.nodeDone,
                  item.status === 'current' && styles.nodeCurrent,
                  item.status === 'upcoming' && styles.nodeUpcoming,
                  item.summary && styles.nodeSummary,
                ]}
              >
                {item.status === 'done' ? (
                  <Ionicons name="checkmark" size={12} color={colors.onPrimary} />
                ) : (
                  <Ionicons
                    name={ICONS[item.id] ?? 'ellipse-outline'}
                    size={12}
                    color={item.status === 'current' ? colors.primary : colors.textMuted}
                  />
                )}
              </View>
              {last ? null : <View style={[styles.connector, { backgroundColor: lineColor }]} />}
            </View>
            <View style={[styles.card, item.summary && styles.summaryCard, last && styles.lastCard]}>
              <View style={styles.cardHead}>
                <Text style={[styles.title, item.summary && styles.summaryTitle]}>{item.title}</Text>
                {item.status === 'current' ? (
                  <Text style={styles.nowPill}>Now</Text>
                ) : null}
              </View>
              {item.value && (item.status !== 'upcoming' || item.summary) ? (
                <Text style={styles.value}>{item.value}</Text>
              ) : null}
              {item.detail && (item.status !== 'upcoming' || item.summary) ? (
                <Text style={styles.detail} numberOfLines={3}>
                  {item.detail}
                </Text>
              ) : null}
            </View>
          </View>
        );
      })}
    </View>
  );
}

function connectorColor(
  current: PlanMilestoneStatus,
  next: PlanMilestoneStatus | undefined,
  colors: ThemeColors,
): string {
  if (current === 'done' && (next === 'done' || next === 'current')) {
    return colors.primary;
  }
  return colors.border;
}

const makeStyles = (colors: ThemeColors) =>
  StyleSheet.create({
    list: {
      paddingTop: 4,
    },
    row: {
      flexDirection: 'row',
      minHeight: 72,
    },
    rail: {
      width: 28,
      alignItems: 'center',
    },
    node: {
      width: 22,
      height: 22,
      borderRadius: 11,
      alignItems: 'center',
      justifyContent: 'center',
      zIndex: 1,
    },
    nodeDone: {
      backgroundColor: colors.primary,
    },
    nodeCurrent: {
      backgroundColor: colors.paleSage,
      borderWidth: 2,
      borderColor: colors.primary,
    },
    nodeUpcoming: {
      backgroundColor: colors.surface,
      borderWidth: 1.5,
      borderColor: colors.border,
    },
    nodeSummary: {
      width: 24,
      height: 24,
      borderRadius: 12,
    },
    connector: {
      width: 2,
      flex: 1,
      minHeight: 18,
      marginVertical: 2,
      borderRadius: 999,
    },
    card: {
      flex: 1,
      minWidth: 0,
      marginLeft: 12,
      marginBottom: 12,
      backgroundColor: colors.elevatedSurface,
      borderWidth: 1,
      borderColor: colors.border,
      borderRadius: 14,
      paddingHorizontal: 14,
      paddingVertical: 12,
    },
    lastCard: {
      marginBottom: 8,
    },
    summaryCard: {
      backgroundColor: colors.paleSage,
      borderColor: colors.border,
    },
    cardHead: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      gap: 8,
    },
    title: {
      flex: 1,
      minWidth: 0,
      fontFamily: fonts.semibold,
      fontSize: 15,
      lineHeight: 20,
      color: colors.text,
    },
    summaryTitle: {
      fontSize: 14,
      letterSpacing: 0.3,
      color: colors.primary,
    },
    nowPill: {
      fontFamily: fonts.semibold,
      fontSize: 11,
      color: colors.primary,
      backgroundColor: colors.lightGreen,
      overflow: 'hidden',
      borderRadius: 999,
      paddingHorizontal: 8,
      paddingVertical: 3,
    },
    value: {
      marginTop: 4,
      fontFamily: fonts.semibold,
      fontSize: 16,
      lineHeight: 22,
      color: colors.primary,
    },
    detail: {
      marginTop: 4,
      fontFamily: fonts.body,
      fontSize: 13,
      lineHeight: 18,
      color: colors.textMuted,
    },
  });
