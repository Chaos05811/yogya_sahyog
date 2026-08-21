import React from 'react';
import { ScrollView, StyleSheet, Text, Pressable, View } from 'react-native';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import type { ThemeColors } from '../../theme/colors';
import { useColors, useThemedStyles } from '../../theme/ThemeProvider';
import { fonts } from '../../theme/typography';
import { getAskAiCopy } from '../../i18n/askAi';

type SuggestionItem = {
  id: string;
  text: string;
  iconType: 'ionicons' | 'mci';
  iconName: string;
};

type SuggestionChipsProps = {
  onSelectChip: (text: string) => void;
  languageId?: string;
};

export function SuggestionChips({ onSelectChip, languageId = 'en' }: SuggestionChipsProps) {
  const colors = useColors();
  const styles = useThemedStyles(makeStyles);
  const copy = getAskAiCopy(languageId);
  const suggestions: SuggestionItem[] = [
    { id: 'crop', text: copy.chipCrop, iconType: 'mci', iconName: 'sprout-outline' },
    { id: 'rain', text: copy.chipRain, iconType: 'mci', iconName: 'weather-rainy' },
    {
      id: 'fertilizer',
      text: copy.chipFertilizer,
      iconType: 'mci',
      iconName: 'bag-personal-outline',
    },
    {
      id: 'schemes',
      text: copy.chipSchemes,
      iconType: 'ionicons',
      iconName: 'business-outline',
    },
    {
      id: 'irrigate',
      text: copy.chipIrrigate,
      iconType: 'ionicons',
      iconName: 'water-outline',
    },
  ];
  return (
    <View style={styles.container}>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
      >
        {suggestions.map((item) => (
          <Pressable
            key={item.id}
            accessibilityRole="button"
            accessibilityLabel={item.text}
            accessibilityHint="Copies this suggestion into the message input field"
            onPress={() => onSelectChip(item.text)}
            style={({ pressed }) => [
              styles.chip,
              pressed && styles.chipPressed,
            ]}
          >
            <View style={styles.iconBox}>
              {item.iconType === 'mci' ? (
                <MaterialCommunityIcons
                  name={item.iconName as any}
                  size={18}
                  color={colors.primary}
                />
              ) : (
                <Ionicons
                  name={item.iconName as any}
                  size={18}
                  color={colors.primary}
                />
              )}
            </View>
            <Text style={styles.chipText}>{item.text}</Text>
          </Pressable>
        ))}
      </ScrollView>
    </View>
  );
}

const makeStyles = (colors: ThemeColors) =>
  StyleSheet.create({
  container: {
    marginVertical: 6,
  },
  scrollContent: {
    paddingHorizontal: 16,
    gap: 8,
  },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.chipBg,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 20,
    paddingHorizontal: 14,
    paddingVertical: 10,
    minHeight: 44,
    gap: 8,

    // Soft shadow
    shadowColor: colors.text,
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.04,
    shadowRadius: 3,
    elevation: 1,
  },
  chipPressed: {
    backgroundColor: colors.lightGreen,
    borderColor: colors.primary,
  },
  iconBox: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  chipText: {
    fontFamily: fonts.semibold,
    fontSize: 13,
    color: colors.text,
  },
});
