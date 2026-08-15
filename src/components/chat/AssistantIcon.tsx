import React from 'react';
import { StyleSheet, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors } from '../../theme/colors';

type AssistantIconProps = {
  size?: number;
};

export function AssistantIcon({ size = 36 }: AssistantIconProps) {
  const iconSize = Math.round(size * 0.52);

  return (
    <View
      style={[
        styles.container,
        {
          width: size,
          height: size,
          borderRadius: size / 2,
        },
      ]}
      accessibilityRole="image"
      accessibilityLabel="Assistant icon"
    >
      <Ionicons name="sparkles" size={iconSize} color={colors.primary} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: '#F0F7EC',
    borderWidth: 1,
    borderColor: '#D4E4CE',
    alignItems: 'center',
    justifyContent: 'center',
    // Soft shadow
    shadowColor: colors.primary,
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.08,
    shadowRadius: 3,
    elevation: 1,
  },
});
