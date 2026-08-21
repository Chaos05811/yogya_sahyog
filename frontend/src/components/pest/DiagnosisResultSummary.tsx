import { StyleSheet, Text, View } from 'react-native';

import type { ThemeColors } from '../../theme/colors';
import { useThemedStyles } from '../../theme/ThemeProvider';
import { fonts } from '../../theme/typography';
import type { MockPestAssessment, PestLiveReport } from '../../types/pest';

type DiagnosisResultSummaryProps = {
  assessment: MockPestAssessment | PestLiveReport;
  live?: boolean;
};

function confidenceLabel(value: MockPestAssessment['confidence']): string {
  return value === 'medium' ? 'Medium confidence' : 'Low confidence';
}

function severityLabel(value: MockPestAssessment['severity']): string {
  if (value === 'high') {
    return 'High';
  }
  if (value === 'moderate') {
    return 'Moderate';
  }
  return 'Low';
}

export function DiagnosisResultSummary({ assessment, live }: DiagnosisResultSummaryProps) {
  const styles = useThemedStyles(makeStyles);

  return (
    <View style={styles.wrap}>
      <View style={styles.demo}>
        <Text style={styles.demoText}>{live ? 'Leaf model report' : 'Demonstration assessment'}</Text>
      </View>
      <Text style={styles.kicker}>Probable disease</Text>
      <Text style={styles.title}>{assessment.possibleCategory}</Text>
      <View style={styles.line} />
      <View style={styles.row}>
        <Text style={styles.muted}>Confidence</Text>
        <Text style={styles.value}>{confidenceLabel(assessment.confidence)}</Text>
      </View>
      <View style={styles.line} />
      <View style={styles.row}>
        <Text style={styles.muted}>Severity</Text>
        <Text style={styles.value}>{severityLabel(assessment.severity)}</Text>
      </View>
      <Text style={styles.basis}>
        {live
          ? 'Based on the CNN leaf reading, explained in plain language for your field.'
          : 'Based on the photo and context you provided.'}
      </Text>
    </View>
  );
}

const makeStyles = (colors: ThemeColors) =>
  StyleSheet.create({
    wrap: {
      marginBottom: 8,
    },
    demo: {
      alignSelf: 'flex-start',
      backgroundColor: colors.paleSage,
      borderRadius: 999,
      paddingHorizontal: 10,
      minHeight: 26,
      justifyContent: 'center',
      marginBottom: 12,
    },
    demoText: {
      fontFamily: fonts.semibold,
      fontSize: 12,
      color: colors.primary,
    },
    kicker: {
      fontFamily: fonts.medium,
      fontSize: 13,
      color: colors.textMuted,
    },
    title: {
      marginTop: 4,
      fontFamily: fonts.bold,
      fontSize: 22,
      lineHeight: 28,
      color: colors.primary,
    },
    line: {
      height: StyleSheet.hairlineWidth,
      backgroundColor: colors.border,
      marginVertical: 10,
    },
    row: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      gap: 12,
    },
    muted: {
      fontFamily: fonts.body,
      fontSize: 15,
      color: colors.textMuted,
    },
    value: {
      fontFamily: fonts.semibold,
      fontSize: 15,
      color: colors.text,
    },
    basis: {
      marginTop: 12,
      fontFamily: fonts.body,
      fontSize: 13,
      lineHeight: 19,
      color: colors.textMuted,
    },
  });
