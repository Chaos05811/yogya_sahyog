import React, { useEffect, useRef } from 'react';
import { Animated, Easing, Pressable, StyleSheet, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import type { ThemeColors } from '../../theme/colors';
import { useColors, useThemedStyles } from '../../theme/ThemeProvider';

type VoiceBlobButtonProps = {
  isListening: boolean;
  onToggleListening: () => void;
};

export function VoiceBlobButton({
  isListening,
  onToggleListening,
}: VoiceBlobButtonProps) {
  const colors = useColors();
  const styles = useThemedStyles(makeStyles);
  // Scale animation for blob pulse
  const scaleAnim = useRef(new Animated.Value(1)).current;
  // Pulse ring 1
  const ring1Anim = useRef(new Animated.Value(0)).current;
  // Pulse ring 2
  const ring2Anim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    let scaleLoop: Animated.CompositeAnimation | null = null;
    let ring1Loop: Animated.CompositeAnimation | null = null;
    let ring2Loop: Animated.CompositeAnimation | null = null;

    if (isListening) {
      // Scale pulse loop (0.94 <-> 1.08)
      scaleLoop = Animated.loop(
        Animated.sequence([
          Animated.timing(scaleAnim, {
            toValue: 1.08,
            duration: 1000,
            easing: Easing.inOut(Easing.ease),
            useNativeDriver: true,
          }),
          Animated.timing(scaleAnim, {
            toValue: 0.94,
            duration: 1000,
            easing: Easing.inOut(Easing.ease),
            useNativeDriver: true,
          }),
        ])
      );

      // Ring 1 pulse loop
      ring1Loop = Animated.loop(
        Animated.sequence([
          Animated.timing(ring1Anim, {
            toValue: 1,
            duration: 1200,
            easing: Easing.out(Easing.ease),
            useNativeDriver: true,
          }),
          Animated.timing(ring1Anim, {
            toValue: 0,
            duration: 0,
            useNativeDriver: true,
          }),
        ])
      );

      // Ring 2 pulse loop (offset by 600ms)
      ring2Loop = Animated.loop(
        Animated.sequence([
          Animated.delay(600),
          Animated.timing(ring2Anim, {
            toValue: 1,
            duration: 1200,
            easing: Easing.out(Easing.ease),
            useNativeDriver: true,
          }),
          Animated.timing(ring2Anim, {
            toValue: 0,
            duration: 0,
            useNativeDriver: true,
          }),
        ])
      );

      scaleLoop.start();
      ring1Loop.start();
      ring2Loop.start();
    } else {
      // Reset animations cleanly
      Animated.timing(scaleAnim, {
        toValue: 1,
        duration: 250,
        useNativeDriver: true,
      }).start();

      ring1Anim.setValue(0);
      ring2Anim.setValue(0);
    }

    return () => {
      scaleLoop?.stop();
      ring1Loop?.stop();
      ring2Loop?.stop();
    };
  }, [isListening, scaleAnim, ring1Anim, ring2Anim]);

  // Interpolations for pulse rings
  const ring1Scale = ring1Anim.interpolate({
    inputRange: [0, 1],
    outputRange: [1, 1.45],
  });
  const ring1Opacity = ring1Anim.interpolate({
    inputRange: [0, 0.5, 1],
    outputRange: [0.35, 0.2, 0],
  });

  const ring2Scale = ring2Anim.interpolate({
    inputRange: [0, 1],
    outputRange: [1, 1.45],
  });
  const ring2Opacity = ring2Anim.interpolate({
    inputRange: [0, 0.5, 1],
    outputRange: [0.35, 0.2, 0],
  });

  return (
    <View style={styles.wrapper}>
      {/* Pulse Rings (rendered only when listening) */}
      {isListening && (
        <>
          <Animated.View
            style={[
              styles.pulseRing,
              {
                transform: [{ scale: ring1Scale }],
                opacity: ring1Opacity,
              },
            ]}
          />
          <Animated.View
            style={[
              styles.pulseRing,
              {
                transform: [{ scale: ring2Scale }],
                opacity: ring2Opacity,
              },
            ]}
          />
        </>
      )}

      {/* Main Mic Button */}
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={isListening ? 'Stop voice input' : 'Start voice input'}
        accessibilityHint="Toggles voice listening mode"
        onPress={onToggleListening}
        style={styles.touchArea}
      >
        <Animated.View
          style={[
            styles.blobContainer,
            isListening ? styles.activeBlob : styles.inactiveBlob,
            {
              transform: [{ scale: scaleAnim }],
            },
          ]}
        >
          <Ionicons
            name={isListening ? 'mic' : 'mic-outline'}
            size={18}
            color={colors.primary}
          />
        </Animated.View>
      </Pressable>
    </View>
  );
}

const BUTTON_SIZE = 40;

const makeStyles = (colors: ThemeColors) =>
  StyleSheet.create({
  wrapper: {
    width: BUTTON_SIZE,
    height: BUTTON_SIZE,
    alignItems: 'center',
    justifyContent: 'center',
  },
  touchArea: {
    width: BUTTON_SIZE,
    height: BUTTON_SIZE,
    alignItems: 'center',
    justifyContent: 'center',
  },
  blobContainer: {
    width: BUTTON_SIZE,
    height: BUTTON_SIZE,
    borderRadius: BUTTON_SIZE / 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  inactiveBlob: {
    backgroundColor: colors.paleSage,
    borderWidth: 1,
    borderColor: colors.border,
  },
  activeBlob: {
    backgroundColor: colors.lightGreen,
    borderWidth: 2,
    borderColor: colors.primary,
    borderRadius: 16,
  },
  pulseRing: {
    position: 'absolute',
    width: BUTTON_SIZE,
    height: BUTTON_SIZE,
    borderRadius: BUTTON_SIZE / 2,
    backgroundColor: colors.mutedSage,
  },
});
