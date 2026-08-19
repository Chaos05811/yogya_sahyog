import { Pressable, StyleSheet, Text, View } from 'react-native';

import type { ThemeColors } from '../../theme/colors';
import { useThemedStyles } from '../../theme/ThemeProvider';
import { fonts } from '../../theme/typography';
import type { PestFollowUpQuestion } from '../../types/pest';

type AdaptiveFollowUpProps = {
  question: PestFollowUpQuestion;
  selected: string | null;
  onSelect: (answer: string) => void;
};

export function AdaptiveFollowUp({ question, selected, onSelect }: AdaptiveFollowUpProps) {
  const styles = useThemedStyles(makeStyles);

  return (
    <View style={styles.wrap}>
      <Text style={styles.label}>{question.question}</Text>
      <View accessibilityLabel="Answer assessment follow-up">
        {question.options.map((option) => {
          const active = option === selected;
          return (
            <Pressable
              key={option}
              accessibilityRole="button"
              accessibilityState={{ selected: active }}
              onPress={() => onSelect(option)}
              style={[styles.row, active && styles.rowSelected]}
            >
              <Text style={[styles.rowText, active && styles.rowTextSelected]}>{option}</Text>
            </Pressable>
          );
        })}
      </View>
      {selected ? <Text style={styles.updated}>Assessment context updated</Text> : null}
    </View>
  );
}

const makeStyles = (colors: ThemeColors) =>
  StyleSheet.create({
    wrap: {
      marginTop: 16,
      marginBottom: 8,
    },
    label: {
      fontFamily: fonts.semibold,
      fontSize: 16,
      color: colors.primary,
      marginBottom: 10,
    },
    row: {
      minHeight: 48,
      borderRadius: 14,
      borderWidth: 1,
      borderColor: colors.border,
      paddingHorizontal: 12,
      justifyContent: 'center',
      marginBottom: 8,
      backgroundColor: colors.inputBg,
    },
    rowSelected: {
      backgroundColor: colors.paleSage,
      borderColor: colors.primary,
    },
    rowText: {
      fontFamily: fonts.medium,
      fontSize: 15,
      color: colors.text,
    },
    rowTextSelected: {
      color: colors.primary,
      fontFamily: fonts.semibold,
    },
    updated: {
      marginTop: 4,
      fontFamily: fonts.medium,
      fontSize: 13,
      color: colors.primary,
    },
  });
