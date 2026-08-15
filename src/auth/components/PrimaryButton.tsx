import React, { useRef } from 'react';
import {
  TouchableOpacity,
  Text,
  StyleSheet,
  ActivityIndicator,
  Animated,
} from 'react-native';
import { FontSize, Radius, getFontFamily } from '../constants/theme';
import { useColors, useThemedStyles } from '../../theme/ThemeProvider';
import type { ThemeColors } from '../../theme/colors';

type Props = {
  label: string;
  onPress: () => void;
  disabled?: boolean;
  loading?: boolean;
  languageId?: string;
};

/**
 * PrimaryButton — Full-width deep-green action button.
 *
 * Features:
 * - Loading state (ActivityIndicator replaces label)
 * - Disabled state (pale fill, muted text)
 * - Subtle scale press animation via Animated.spring
 */
export default function PrimaryButton({
  label,
  onPress,
  disabled = false,
  loading = false,
  languageId = 'en',
}: Props) {
  const Colors = useColors();
  const styles = useThemedStyles(makeStyles);
  const scale = useRef(new Animated.Value(1)).current;

  const handlePressIn = () => {
    Animated.spring(scale, {
      toValue: 0.97,
      useNativeDriver: true,
      friction: 10,
      tension: 200,
    }).start();
  };

  const handlePressOut = () => {
    Animated.spring(scale, {
      toValue: 1,
      useNativeDriver: true,
      friction: 10,
      tension: 200,
    }).start();
  };

  const isDisabled = disabled || loading;

  return (
    <Animated.View style={{ transform: [{ scale }] }}>
      <TouchableOpacity
        style={[styles.button, isDisabled && styles.buttonDisabled]}
        onPress={onPress}
        onPressIn={handlePressIn}
        onPressOut={handlePressOut}
        disabled={isDisabled}
        activeOpacity={0.88}
        accessibilityRole="button"
        accessibilityLabel={label}
        accessibilityState={{ disabled: isDisabled, busy: loading }}
      >
        {loading ? (
          <ActivityIndicator color={Colors.white} size="small" />
        ) : (
          <Text style={[styles.label, { fontFamily: getFontFamily(languageId, '700') }, isDisabled && styles.labelDisabled]}>
            {label}
          </Text>
        )}
      </TouchableOpacity>
    </Animated.View>
  );
}

const makeStyles = (Colors: ThemeColors) =>
  StyleSheet.create({
  button: {
    width: '100%',
    height: 54,
    backgroundColor: Colors.primary,
    borderRadius: Radius.button,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: Colors.primary,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.30,
    shadowRadius: 8,
    elevation: 5,
  },
  buttonDisabled: {
    backgroundColor: Colors.lightGreen,
    shadowOpacity: 0,
    elevation: 0,
  },
  label: {
    fontSize: FontSize.button,
    fontWeight: '700',
    color: Colors.white,
    letterSpacing: 0.2,
  },
  labelDisabled: {
    color: Colors.mutedText,
  },
});
