import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  AccessibilityRole,
} from 'react-native';
import type { Language } from '../../constants/languages';
import GlowCard from '../GlowCard';
import type { ThemeColors } from '../../../theme/colors';
import { useThemedStyles } from '../../../theme/ThemeProvider';

type Props = {
  language: Language;
  selected: boolean;
  onPress: () => void;
};

export default function LanguageCard({ language, selected, onPress }: Props) {
  const styles = useThemedStyles(makeStyles);

  return (
    <GlowCard
      variant="language"
      selected={selected}
      onPress={onPress}
      borderRadius={16}
      accessibilityRole={'radio' as AccessibilityRole}
      accessibilityLabel={language.nativeLabel}
      accessibilityState={{ checked: selected }}
    >
      <View style={styles.cardInner}>
        {/* Language labels */}
        <View style={styles.labelGroup}>
          <Text style={[styles.nativeLabel, selected && styles.nativeLabelSelected]}>
            {language.nativeLabel}
          </Text>
          {language.label && language.label !== language.nativeLabel ? (
            <Text style={styles.englishLabel}>{language.label}</Text>
          ) : null}
        </View>

        {/* Circular radio indicator */}
        <View style={[styles.radio, selected && styles.radioSelected]}>
          {selected && <View style={styles.radioDot} />}
        </View>
      </View>
    </GlowCard>
  );
}

const makeStyles = (colors: ThemeColors) =>
  StyleSheet.create({
  cardInner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingVertical: 18,
  },
  labelGroup: {
    flex: 1,
  },
  nativeLabel: {
    fontSize: 20,
    fontWeight: '600',
    color: colors.text,
    letterSpacing: 0.1,
  },
  nativeLabelSelected: {
    color: colors.secondary,
  },
  englishLabel: {
    fontSize: 13,
    color: colors.textMuted,
    marginTop: 2,
  },
  radio: {
    width: 26,
    height: 26,
    borderRadius: 13,
    borderWidth: 2,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: 16,
  },
  radioSelected: {
    borderColor: colors.primary,
    backgroundColor: colors.primary,
  },
  radioDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: colors.onPrimary,
  },
});
