import { StyleSheet, Text, View } from 'react-native';

import type { ThemeColors } from '../../theme/colors';
import { useThemedStyles } from '../../theme/ThemeProvider';
import { fonts } from '../../theme/typography';
import type { NutrientCode, NutrientNeedLevel } from '../../types/fertilizer';
import { nutrientFillRatio, nutrientLevelLabel } from '../../utils/fertilizerRecommendation';

type NutrientIndicatorProps = {
  code: NutrientCode;
  name: string;
  level: NutrientNeedLevel;
  explanation: string;
  colour: string;
};

export function NutrientIndicator({
  code,
  name,
  level,
  explanation,
  colour,
}: NutrientIndicatorProps) {
  const styles = useThemedStyles(makeStyles);
  const fill = nutrientFillRatio(level);

  return (
    <View
      accessibilityRole="text"
      accessibilityLabel={`${name}, ${nutrientLevelLabel(level)}. ${explanation}. General nutrient-need level, not a soil-test measurement.`}
      style={styles.row}
    >
      <View style={[styles.badge, { backgroundColor: colour }]}>
        <Text style={styles.code}>{code}</Text>
      </View>
      <View style={styles.body}>
        <View style={styles.titleRow}>
          <Text style={styles.name}>{name}</Text>
          <Text style={styles.level}>{nutrientLevelLabel(level)}</Text>
        </View>
        <Text style={styles.purpose}>{explanation}</Text>
        <View style={styles.track} accessibilityElementsHidden>
          <View style={[styles.fill, { flex: fill, backgroundColor: colour }]} />
          <View style={{ flex: 1 - fill }} />
        </View>
        <Text style={styles.caption}>General nutrient-need level</Text>
      </View>
    </View>
  );
}

const makeStyles = (colors: ThemeColors) =>
  StyleSheet.create({
    row: {
      flexDirection: 'row',
      gap: 12,
      paddingVertical: 12,
    },
    badge: {
      width: 40,
      height: 40,
      borderRadius: 12,
      alignItems: 'center',
      justifyContent: 'center',
    },
    code: {
      fontFamily: fonts.bold,
      fontSize: 16,
      color: colors.onPrimary,
    },
    body: {
      flex: 1,
    },
    titleRow: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      gap: 8,
    },
    name: {
      fontFamily: fonts.semibold,
      fontSize: 16,
      color: colors.text,
    },
    level: {
      fontFamily: fonts.medium,
      fontSize: 13,
      color: colors.text,
    },
    purpose: {
      marginTop: 4,
      fontFamily: fonts.body,
      fontSize: 13,
      lineHeight: 18,
      color: colors.textMuted,
    },
    track: {
      marginTop: 8,
      height: 8,
      borderRadius: 999,
      backgroundColor: colors.chipBg,
      overflow: 'hidden',
      flexDirection: 'row',
    },
    fill: {
      height: 8,
      borderRadius: 999,
    },
    caption: {
      marginTop: 4,
      fontFamily: fonts.body,
      fontSize: 11,
      color: colors.textMuted,
    },
  });
