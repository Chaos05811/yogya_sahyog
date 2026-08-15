import React from 'react';
import { Alert, Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import type { ThemeColors } from '../../theme/colors';
import { useColors, useThemedStyles } from '../../theme/ThemeProvider';
import { fonts } from '../../theme/typography';

type FarmContextPillProps = {
  farmName?: string;
  locationName?: string;
  onPress?: () => void;
};

export function FarmContextPill({
  farmName = 'Greenfield Farm',
  locationName = 'Ahmedabad',
  onPress,
}: FarmContextPillProps) {
  const colors = useColors();
  const styles = useThemedStyles(makeStyles);
  const handlePress = () => {
    if (onPress) {
      onPress();
    } else {
      Alert.alert(
        'Farm Selector',
        'Farm selection flow will be connected later.',
        [{ text: 'OK' }]
      );
    }
  };

  return (
    <View style={styles.wrapper}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Open farm selector"
        accessibilityHint="Shows current farm and location"
        onPress={handlePress}
        style={({ pressed }) => [
          styles.pill,
          pressed && styles.pressed,
        ]}
      >
        <Ionicons name="location" size={14} color={colors.primary} />
        <Text style={styles.text}>
          {farmName} • {locationName}
        </Text>
        <Ionicons name="chevron-down" size={14} color={colors.textMuted} />
      </Pressable>
    </View>
  );
}

const makeStyles = (colors: ThemeColors) =>
  StyleSheet.create({
  wrapper: {
    alignItems: 'center',
    marginVertical: 6,
  },
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 20,
    paddingHorizontal: 14,
    paddingVertical: 7,

    // Soft shadow
    shadowColor: colors.text,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
  },
  pressed: {
    backgroundColor: colors.selectedCard,
    borderColor: colors.primary,
  },
  text: {
    fontFamily: fonts.medium,
    fontSize: 13,
    color: colors.text,
  },
});
