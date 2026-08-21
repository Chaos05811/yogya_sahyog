import { StyleSheet, Text, View } from 'react-native';

import type { ThemeColors } from '../../theme/colors';
import { useThemedStyles } from '../../theme/ThemeProvider';
import { fonts } from '../../theme/typography';
import type { MockPestAssessment, PestLiveReport } from '../../types/pest';

type SummaryLabels = {
  leafReport?: string;
  demoReport?: string;
  probableDisease?: string;
  confidence?: string;
  severity?: string;
  basisLive?: string;
  basisDemo?: string;
  mediumConfidence?: string;
  lowConfidence?: string;
  high?: string;
  moderate?: string;
  low?: string;
};

type DiagnosisResultSummaryProps = {
  assessment: MockPestAssessment | PestLiveReport;
  live?: boolean;
  labels?: SummaryLabels;
};

function confidenceLabel(
  value: MockPestAssessment['confidence'],
  labels?: SummaryLabels,
): string {
  return value === 'medium'
    ? labels?.mediumConfidence ?? 'Medium confidence'
    : labels?.lowConfidence ?? 'Low confidence';
}

function severityLabel(
  value: MockPestAssessment['severity'],
  labels?: SummaryLabels,
): string {
  if (value === 'high') {
    return labels?.high ?? 'High';
  }
  if (value === 'moderate') {
    return labels?.moderate ?? 'Moderate';
  }
  return labels?.low ?? 'Low';
}

export function DiagnosisResultSummary({
  assessment,
  live,
  labels,
}: DiagnosisResultSummaryProps) {
  const styles = useThemedStyles(makeStyles);

  return (
    <View style={styles.wrap}>
      <View style={styles.demo}>
        <Text style={styles.demoText}>
          {live ? labels?.leafReport ?? 'Leaf model report' : labels?.demoReport ?? 'Demo assessment'}
        </Text>
      </View>
      <Text style={styles.kicker}>{labels?.probableDisease ?? 'Probable disease'}</Text>
      <Text style={styles.title}>{assessment.possibleCategory}</Text>
      <View style={styles.line} />
      <View style={styles.row}>
        <Text style={styles.muted}>{labels?.confidence ?? 'Confidence'}</Text>
        <Text style={styles.value}>{confidenceLabel(assessment.confidence, labels)}</Text>
      </View>
      <View style={styles.line} />
      <View style={styles.row}>
        <Text style={styles.muted}>{labels?.severity ?? 'Severity'}</Text>
        <Text style={styles.value}>{severityLabel(assessment.severity, labels)}</Text>
      </View>
      <Text style={styles.basis}>
        {live
          ? labels?.basisLive ??
            'Based on the CNN leaf reading, explained in plain language for your field.'
          : labels?.basisDemo ?? 'Based on the photo and context you provided.'}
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
      paddingVertical: 4,
      marginBottom: 10,
    },
    demoText: {
      fontFamily: fonts.semibold,
      fontSize: 11,
      color: colors.primary,
    },
    kicker: {
      fontFamily: fonts.medium,
      fontSize: 12,
      color: colors.textMuted,
      marginBottom: 4,
    },
    title: {
      fontFamily: fonts.semibold,
      fontSize: 22,
      lineHeight: 28,
      color: colors.text,
      marginBottom: 10,
    },
    line: {
      height: StyleSheet.hairlineWidth,
      backgroundColor: colors.border,
    },
    row: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      paddingVertical: 10,
    },
    muted: {
      fontFamily: fonts.body,
      fontSize: 14,
      color: colors.textMuted,
    },
    value: {
      fontFamily: fonts.semibold,
      fontSize: 14,
      color: colors.text,
    },
    basis: {
      marginTop: 8,
      fontFamily: fonts.body,
      fontSize: 13,
      lineHeight: 19,
      color: colors.textMuted,
    },
  });
