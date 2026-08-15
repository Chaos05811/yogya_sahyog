import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  AccessibilityRole,
} from 'react-native';
import type { Language } from '../../constants/languages';
import GlowCard from '../GlowCard';

type Props = {
  language: Language;
  selected: boolean;
  onPress: () => void;
};

export default function LanguageCard({ language, selected, onPress }: Props) {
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

const PRIMARY = '#075B20';
const SECONDARY = '#2E7D32';
const MAIN_TEXT = '#102318';
const MUTED_TEXT = '#607064';
const LIGHT_BORDER = '#D8E4D5';

const styles = StyleSheet.create({
  cardInner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingVertical: 18,
  },

  /* ── Labels ── */
  labelGroup: {
    flex: 1,
  },
  nativeLabel: {
    fontSize: 20,
    fontWeight: '600',
    color: MAIN_TEXT,
    letterSpacing: 0.1,
  },
  nativeLabelSelected: {
    color: SECONDARY,
  },
  englishLabel: {
    fontSize: 13,
    color: MUTED_TEXT,
    marginTop: 2,
  },

  /* ── Radio ── */
  radio: {
    width: 26,
    height: 26,
    borderRadius: 13,
    borderWidth: 2,
    borderColor: LIGHT_BORDER,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: 16,
  },
  radioSelected: {
    borderColor: PRIMARY,
    backgroundColor: PRIMARY,
  },
  radioDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: '#FFFFFF',
  },
});
