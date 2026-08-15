import React, { useEffect, useRef } from 'react';
import {
  Animated,
  StyleSheet,
  View,
  TouchableOpacity,
  StyleProp,
  ViewStyle,
  AccessibilityRole,
  Easing,
} from 'react-native';
import { useColors } from '../../theme/ThemeProvider';

export type GlowCardProps = {
  children: React.ReactNode;
  /** Whether card is selected (for language card variant) */
  selected?: boolean;
  /** Whether card input is focused (for auth card variant) */
  isFocused?: boolean;
  /** Card style variant */
  variant?: 'language' | 'authCard';
  /** Border radius of card (default 20 for language, 22 for auth) */
  borderRadius?: number;
  /** Press handler for interactive cards */
  onPress?: () => void;
  /** Additional container style */
  style?: StyleProp<ViewStyle>;
  /** Accessibility props */
  accessibilityRole?: AccessibilityRole;
  accessibilityLabel?: string;
  accessibilityState?: { checked?: boolean; disabled?: boolean };
  disabled?: boolean;
};

/**
 * GlowCard — Android-compatible card with soft edge glow.
 *
 * Simulates a diffused glow on Android and iOS using 3 multi-layered,
 * translucent outer views that extend past the card boundary.
 */
export default function GlowCard({
  children,
  selected = false,
  isFocused = false,
  variant = 'language',
  borderRadius = variant === 'language' ? 18 : 22,
  onPress,
  style,
  accessibilityRole,
  accessibilityLabel,
  accessibilityState,
  disabled,
}: GlowCardProps) {
  const Colors = useColors();
  // Glow intensity (0 to 1)
  const animValue = useRef(new Animated.Value(selected || isFocused ? 1 : 0)).current;
  // Press scale (1 to 1.02)
  const pressScale = useRef(new Animated.Value(1)).current;
  // Extra press glow boost (0 to 1)
  const pressGlow = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    const target = selected || isFocused ? 1 : 0;
    Animated.timing(animValue, {
      toValue: target,
      duration: 250,
      easing: Easing.out(Easing.quad),
      useNativeDriver: true,
    }).start();
  }, [selected, isFocused, animValue]);

  const handlePressIn = () => {
    if (!onPress) return;
    Animated.parallel([
      Animated.timing(pressScale, {
        toValue: 1.018,
        duration: 180,
        easing: Easing.out(Easing.quad),
        useNativeDriver: true,
      }),
      Animated.timing(pressGlow, {
        toValue: 1,
        duration: 180,
        useNativeDriver: true,
      }),
    ]).start();
  };

  const handlePressOut = () => {
    if (!onPress) return;
    Animated.parallel([
      Animated.timing(pressScale, {
        toValue: 1,
        duration: 200,
        easing: Easing.out(Easing.quad),
        useNativeDriver: true,
      }),
      Animated.timing(pressGlow, {
        toValue: 0,
        duration: 200,
        useNativeDriver: true,
      }),
    ]).start();
  };

  // Base card opacity & scale
  const defaultGlowOpacity = variant === 'language' ? 0.14 : 0.12;
  const activeGlowOpacity = variant === 'language' ? 0.28 : 0.22;

  // Interpolate glow opacity between default and active states + press boost
  const baseGlowOpacity = animValue.interpolate({
    inputRange: [0, 1],
    outputRange: [defaultGlowOpacity, activeGlowOpacity],
  });

  const totalGlowOpacity = Animated.add(
    baseGlowOpacity,
    pressGlow.interpolate({
      inputRange: [0, 1],
      outputRange: [0, 0.10],
    })
  );

  // Card scale animation (selected cards sit slightly elevated)
  const baseScale = animValue.interpolate({
    inputRange: [0, 1],
    outputRange: [1, variant === 'language' ? 1.015 : 1],
  });

  const finalScale = Animated.multiply(baseScale, pressScale);

  // Border colors
  const borderColor = selected
    ? Colors.primary
    : isFocused
    ? Colors.primary
    : Colors.border;

  const cardBg = selected ? Colors.selectedCard : Colors.surface;

  const GlowLayers = (
    <>
      {/* Outer soft halo layer */}
      <Animated.View
        style={[
          styles.glowLayer,
          {
            top: -7,
            bottom: -7,
            left: -7,
            right: -7,
            borderRadius: borderRadius + 7,
            backgroundColor: selected ? Colors.glowSelected : Colors.glowDefault,
            opacity: Animated.multiply(totalGlowOpacity, 0.35),
          },
        ]}
      />
      {/* Middle halo layer */}
      <Animated.View
        style={[
          styles.glowLayer,
          {
            top: -4,
            bottom: -4,
            left: -4,
            right: -4,
            borderRadius: borderRadius + 4,
            backgroundColor: selected ? Colors.glowSelected : Colors.glowDefault,
            opacity: Animated.multiply(totalGlowOpacity, 0.60),
          },
        ]}
      />
      {/* Inner halo layer */}
      <Animated.View
        style={[
          styles.glowLayer,
          {
            top: -2,
            bottom: -2,
            left: -2,
            right: -2,
            borderRadius: borderRadius + 2,
            backgroundColor: selected ? Colors.glowSelected : Colors.glowDefault,
            opacity: Animated.multiply(totalGlowOpacity, 0.85),
          },
        ]}
      />
    </>
  );

  const containerStyle = [
    styles.wrapper,
    { transform: [{ scale: finalScale }] },
    style,
  ];

  if (onPress) {
    return (
      <Animated.View style={containerStyle}>
        {GlowLayers}
        <TouchableOpacity
          style={[
            styles.cardContent,
            {
              borderRadius,
              borderColor,
              backgroundColor: cardBg,
              borderWidth: selected ? 1.8 : 1.5,
            },
          ]}
          onPress={onPress}
          onPressIn={handlePressIn}
          onPressOut={handlePressOut}
          activeOpacity={0.9}
          accessibilityRole={accessibilityRole}
          accessibilityLabel={accessibilityLabel}
          accessibilityState={accessibilityState}
          disabled={disabled}
        >
          {children}
        </TouchableOpacity>
      </Animated.View>
    );
  }

  return (
    <Animated.View style={containerStyle}>
      {GlowLayers}
      <View
        style={[
          styles.cardContent,
          {
            borderRadius,
            borderColor,
            backgroundColor: cardBg,
            borderWidth: isFocused ? 1.5 : 1,
          },
        ]}
      >
        {children}
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    marginVertical: 4,
    position: 'relative',
  },
  glowLayer: {
    position: 'absolute',
    pointerEvents: 'none',
  },
  cardContent: {
    overflow: 'hidden',
  },
});
