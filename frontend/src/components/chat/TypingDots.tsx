import React, { useEffect, useRef } from 'react';
import { Animated, Easing, StyleSheet, View } from 'react-native';

import type { ThemeColors } from '../../theme/colors';
import { useColors, useThemedStyles } from '../../theme/ThemeProvider';

/** Three floating dots that bounce in a soft wave while the backend replies. */
export function TypingDots() {
  const colors = useColors();
  const styles = useThemedStyles(makeStyles);
  const d1 = useRef(new Animated.Value(0)).current;
  const d2 = useRef(new Animated.Value(0)).current;
  const d3 = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    const bounce = (anim: Animated.Value, delay: number) =>
      Animated.loop(
        Animated.sequence([
          Animated.delay(delay),
          Animated.timing(anim, {
            toValue: 1,
            duration: 320,
            easing: Easing.out(Easing.quad),
            useNativeDriver: true,
          }),
          Animated.timing(anim, {
            toValue: 0,
            duration: 320,
            easing: Easing.in(Easing.quad),
            useNativeDriver: true,
          }),
          Animated.delay(80),
        ]),
      );

    const a1 = bounce(d1, 0);
    const a2 = bounce(d2, 140);
    const a3 = bounce(d3, 280);
    a1.start();
    a2.start();
    a3.start();
    return () => {
      a1.stop();
      a2.stop();
      a3.stop();
    };
  }, [d1, d2, d3]);

  const float = (anim: Animated.Value) => ({
    transform: [
      {
        translateY: anim.interpolate({
          inputRange: [0, 1],
          outputRange: [0, -4],
        }),
      },
      {
        scale: anim.interpolate({
          inputRange: [0, 1],
          outputRange: [0.9, 1.08],
        }),
      },
    ],
    opacity: anim.interpolate({
      inputRange: [0, 1],
      outputRange: [0.3, 0.95],
    }),
  });

  return (
    <View
      style={styles.row}
      accessibilityRole="progressbar"
      accessibilityLabel="Assistant is thinking"
    >
      <Animated.View style={[styles.dot, { backgroundColor: colors.primary }, float(d1)]} />
      <Animated.View style={[styles.dot, { backgroundColor: colors.primary }, float(d2)]} />
      <Animated.View style={[styles.dot, { backgroundColor: colors.primary }, float(d3)]} />
    </View>
  );
}

const makeStyles = (_colors: ThemeColors) =>
  StyleSheet.create({
    row: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 4,
      paddingVertical: 2,
      minHeight: 14,
    },
    dot: {
      width: 4,
      height: 4,
      borderRadius: 2,
    },
  });
