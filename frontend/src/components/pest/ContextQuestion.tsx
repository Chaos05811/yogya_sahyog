import { Pressable, StyleSheet, Text, View } from 'react-native';

import type { ThemeColors } from '../../theme/colors';
import { useThemedStyles } from '../../theme/ThemeProvider';
import { fonts } from '../../theme/typography';

type Option<Id extends string> = {
  id: Id;
  label: string;
};

type ContextQuestionProps<Id extends string> = {
  label: string;
  accessibilityLabel: string;
  options: Option<Id>[];
  selectedId: Id | '';
  onSelect: (id: Id) => void;
  hint?: string;
};

export function ContextQuestion<Id extends string>({
  label,
  accessibilityLabel,
  options,
  selectedId,
  onSelect,
  hint,
}: ContextQuestionProps<Id>) {
  const styles = useThemedStyles(makeStyles);

  return (
    <View style={styles.block}>
      <Text style={styles.label}>{label}</Text>
      {hint ? <Text style={styles.hint}>{hint}</Text> : null}
      <View accessibilityLabel={accessibilityLabel}>
        {options.map((option) => {
          const selected = option.id === selectedId;
          return (
            <Pressable
              key={option.id}
              accessibilityRole="button"
              accessibilityState={{ selected }}
              onPress={() => onSelect(option.id)}
              style={[styles.row, selected && styles.rowSelected]}
            >
              <Text style={[styles.rowText, selected && styles.rowTextSelected]}>{option.label}</Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

const makeStyles = (colors: ThemeColors) =>
  StyleSheet.create({
    block: {
      marginBottom: 24,
    },
    label: {
      fontFamily: fonts.semibold,
      fontSize: 16,
      color: colors.primary,
      marginBottom: 10,
    },
    hint: {
      marginTop: -6,
      marginBottom: 10,
      fontFamily: fonts.body,
      fontSize: 13,
      color: colors.textMuted,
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
  });
