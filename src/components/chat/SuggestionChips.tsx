import React from 'react';
import { ScrollView, StyleSheet, Text, Pressable, View } from 'react-native';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { colors } from '../../theme/colors';
import { fonts } from '../../theme/typography';

type SuggestionItem = {
  id: string;
  text: string;
  iconType: 'ionicons' | 'mci';
  iconName: string;
};

const SUGGESTIONS: SuggestionItem[] = [
  {
    id: 'crop',
    text: 'Best crop for my soil',
    iconType: 'mci',
    iconName: 'sprout-outline',
  },
  {
    id: 'rain',
    text: 'Will it rain tomorrow?',
    iconType: 'mci',
    iconName: 'weather-rainy',
  },
  {
    id: 'fertilizer',
    text: 'Recommend fertilizer',
    iconType: 'mci',
    iconName: 'bag-personal-outline',
  },
  {
    id: 'schemes',
    text: 'Check government schemes',
    iconType: 'ionicons',
    iconName: 'business-outline',
  },
  {
    id: 'irrigate',
    text: 'How should I irrigate?',
    iconType: 'ionicons',
    iconName: 'water-outline',
  },
];

type SuggestionChipsProps = {
  onSelectChip: (text: string) => void;
};

export function SuggestionChips({ onSelectChip }: SuggestionChipsProps) {
  return (
    <View style={styles.container}>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
      >
        {SUGGESTIONS.map((item) => (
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

const styles = StyleSheet.create({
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
    backgroundColor: '#F2F7F0',
    borderWidth: 1,
    borderColor: '#D4E4CF',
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
    backgroundColor: '#E4F0DE',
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
