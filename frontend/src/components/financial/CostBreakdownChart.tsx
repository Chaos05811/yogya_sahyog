import { useEffect, useMemo, useState } from 'react';
import { AccessibilityInfo, StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, G, Path } from 'react-native-svg';

import type { ThemeColors } from '../../theme/colors';
import { useColors, useThemedStyles } from '../../theme/ThemeProvider';
import { fonts } from '../../theme/typography';
import type { CropCostBreakdown } from '../../types/financial';
import { BREAKDOWN_ORDER, formatIndianCurrency } from '../../utils/financialEstimate';

export type ChartSlice = {
  key: keyof CropCostBreakdown;
  label: string;
  amount: number;
  percent: number;
  color: string;
};

type CostBreakdownChartProps = {
  breakdown: CropCostBreakdown;
  percentages: CropCostBreakdown;
  total: number;
  labels: Record<keyof CropCostBreakdown, string>;
};

const SIZE = 204;
const STROKE = 28;
const RADIUS = (SIZE - STROKE) / 2;
const CENTER = SIZE / 2;

function chartColors(colors: ThemeColors): Record<keyof CropCostBreakdown, string> {
  return {
    seeds: colors.primary,
    fertilizer: colors.secondary,
    irrigation: colors.mutedSage,
    labour: colors.saffron,
    pestManagement: '#C47A3A',
    other: colors.textMuted,
  };
}

function polar(cx: number, cy: number, r: number, angleDeg: number): { x: number; y: number } {
  const rad = ((angleDeg - 90) * Math.PI) / 180;
  return { x: cx + r * Math.cos(rad), y: cy + r * Math.sin(rad) };
}

function describeArc(startAngle: number, endAngle: number): string {
  const start = polar(CENTER, CENTER, RADIUS, endAngle);
  const end = polar(CENTER, CENTER, RADIUS, startAngle);
  const largeArc = endAngle - startAngle <= 180 ? 0 : 1;
  return `M ${start.x} ${start.y} A ${RADIUS} ${RADIUS} 0 ${largeArc} 0 ${end.x} ${end.y}`;
}

export function CostBreakdownChart({
  breakdown,
  percentages,
  total,
  labels,
}: CostBreakdownChartProps) {
  const colors = useColors();
  const styles = useThemedStyles(makeStyles);
  const palette = chartColors(colors);
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    let frame = 0;
    let cancelled = false;

    AccessibilityInfo.isReduceMotionEnabled().then((reduce) => {
      if (cancelled) {
        return;
      }
      if (reduce) {
        setProgress(1);
        return;
      }
      const started = Date.now();
      const duration = 600;
      const tick = () => {
        if (cancelled) {
          return;
        }
        const t = Math.min(1, (Date.now() - started) / duration);
        const eased = 1 - (1 - t) * (1 - t);
        setProgress(eased);
        if (t < 1) {
          frame = requestAnimationFrame(tick);
        }
      };
      frame = requestAnimationFrame(tick);
    });

    return () => {
      cancelled = true;
      cancelAnimationFrame(frame);
    };
  }, [breakdown, total]);

  const slices: ChartSlice[] = useMemo(
    () =>
      BREAKDOWN_ORDER.map((key) => ({
        key,
        label: labels[key],
        amount: breakdown[key],
        percent: percentages[key],
        color: palette[key],
      })),
    [breakdown, labels, palette, percentages],
  );

  const arcs = useMemo(() => {
    let angle = 0;
    const sweepLimit = 359.9 * progress;
    return slices
      .map((slice) => {
        const sweep = (slice.percent / 100) * 359.9;
        const start = angle;
        const end = Math.min(angle + sweep, sweepLimit);
        angle += sweep;
        if (end <= start || progress <= 0) {
          return null;
        }
        return { ...slice, path: describeArc(start, end) };
      })
      .filter((slice): slice is ChartSlice & { path: string } => slice !== null);
  }, [progress, slices]);

  return (
    <View
      accessibilityRole="image"
      accessibilityLabel="Estimated cost breakdown chart"
      style={styles.wrap}
    >
      <View style={styles.chartBox}>
        <Svg width={SIZE} height={SIZE}>
          <Circle
            cx={CENTER}
            cy={CENTER}
            r={RADIUS}
            stroke={colors.border}
            strokeWidth={STROKE}
            fill="none"
          />
          <G>
            {arcs.map((slice) => (
              <Path
                key={slice.key}
                d={slice.path}
                stroke={slice.color}
                strokeWidth={STROKE}
                strokeLinecap="butt"
                fill="none"
              />
            ))}
          </G>
        </Svg>
        <View pointerEvents="none" style={styles.centerLabel}>
          <Text style={styles.centerCaption}>Estimated</Text>
          <Text style={styles.centerValue}>{formatIndianCurrency(total)}</Text>
        </View>
      </View>

      <View style={styles.legend}>
        {slices.map((slice) => (
          <View key={slice.key} style={styles.legendRow}>
            <View style={[styles.swatch, { backgroundColor: slice.color }]} />
            <Text style={styles.legendLabel}>{slice.label}</Text>
            <Text style={styles.legendPercent}>{slice.percent.toFixed(1)}%</Text>
            <Text style={styles.legendAmount}>{formatIndianCurrency(slice.amount)}</Text>
          </View>
        ))}
      </View>
    </View>
  );
}

const makeStyles = (colors: ThemeColors) =>
  StyleSheet.create({
    wrap: {
      alignItems: 'center',
    },
    chartBox: {
      width: SIZE,
      height: SIZE,
      alignItems: 'center',
      justifyContent: 'center',
      marginBottom: 16,
    },
    centerLabel: {
      position: 'absolute',
      alignItems: 'center',
      paddingHorizontal: 12,
    },
    centerCaption: {
      fontFamily: fonts.medium,
      fontSize: 12,
      color: colors.textMuted,
    },
    centerValue: {
      fontFamily: fonts.bold,
      fontSize: 16,
      color: colors.text,
      marginTop: 2,
    },
    legend: {
      alignSelf: 'stretch',
      gap: 10,
    },
    legendRow: {
      flexDirection: 'row',
      alignItems: 'center',
      minHeight: 22,
      gap: 8,
    },
    swatch: {
      width: 10,
      height: 10,
      borderRadius: 5,
    },
    legendLabel: {
      flex: 1,
      fontFamily: fonts.medium,
      fontSize: 14,
      color: colors.text,
    },
    legendPercent: {
      width: 52,
      textAlign: 'right',
      fontFamily: fonts.medium,
      fontSize: 13,
      color: colors.textMuted,
    },
    legendAmount: {
      width: 92,
      textAlign: 'right',
      fontFamily: fonts.semibold,
      fontSize: 14,
      color: colors.text,
    },
  });
