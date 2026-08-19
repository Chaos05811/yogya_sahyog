import { StyleSheet, Text, View } from 'react-native';

import type { ThemeColors } from '../../theme/colors';
import { useColors, useThemedStyles } from '../../theme/ThemeProvider';
import { fonts } from '../../theme/typography';
import type { TimelineStep } from '../../types/fertilizer';

type ApplicationTimelineProps = {
  steps: TimelineStep[];
};

export function ApplicationTimeline({ steps }: ApplicationTimelineProps) {
  const colors = useColors();
  const styles = useThemedStyles(makeStyles);

  return (
    <View>
      {steps.map((step, index) => {
        const last = index === steps.length - 1;
        const active = step.state === 'current';
        return (
          <View key={step.id} style={styles.step}>
            <View style={styles.rail}>
              <View
                style={[
                  styles.dot,
                  { backgroundColor: active ? colors.primary : colors.paleSage },
                  active && styles.dotActive,
                ]}
              />
              {last ? null : <View style={styles.line} />}
            </View>
            <View style={[styles.body, last && styles.bodyLast]}>
              <Text style={styles.timing}>{step.timing}</Text>
              <Text style={styles.title}>{step.title}</Text>
              <Text style={styles.description}>{step.description}</Text>
            </View>
          </View>
        );
      })}
    </View>
  );
}

const makeStyles = (colors: ThemeColors) =>
  StyleSheet.create({
    step: {
      flexDirection: 'row',
      alignItems: 'flex-start',
    },
    rail: {
      width: 22,
      alignItems: 'center',
    },
    dot: {
      width: 12,
      height: 12,
      borderRadius: 6,
      marginTop: 4,
    },
    dotActive: {
      borderWidth: 2,
      borderColor: colors.lightGreen,
    },
    line: {
      width: 2,
      flex: 1,
      minHeight: 28,
      backgroundColor: colors.border,
      marginVertical: 4,
    },
    body: {
      flex: 1,
      paddingLeft: 10,
      paddingBottom: 16,
    },
    bodyLast: {
      paddingBottom: 0,
    },
    timing: {
      fontFamily: fonts.semibold,
      fontSize: 14,
      color: colors.primary,
    },
    title: {
      marginTop: 2,
      fontFamily: fonts.semibold,
      fontSize: 15,
      color: colors.text,
    },
    description: {
      marginTop: 4,
      fontFamily: fonts.body,
      fontSize: 13,
      lineHeight: 19,
      color: colors.textMuted,
    },
  });
