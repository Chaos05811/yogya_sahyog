import React, { useEffect, useRef } from 'react';
import { Animated, Easing, Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import type { ThemeColors } from '../../theme/colors';
import { useColors, useThemedStyles } from '../../theme/ThemeProvider';
import { fonts } from '../../theme/typography';
import { getAskAiCopy } from '../../i18n/askAi';

type ListeningStatusProps = {
  onStopListening: () => void;
  languageId?: string;
};

export function ListeningStatus({ onStopListening, languageId = 'en' }: ListeningStatusProps) {
  const colors = useColors();
  const styles = useThemedStyles(makeStyles);
  const copy = getAskAiCopy(languageId);
  const anim1 = useRef(new Animated.Value(0.3)).current;
  const anim2 = useRef(new Animated.Value(0.7)).current;
  const anim3 = useRef(new Animated.Value(0.4)).current;

  useEffect(() => {
    const createBarAnim = (anim: Animated.Value, delay: number) => {
      return Animated.loop(
        Animated.sequence([
          Animated.timing(anim, {
            toValue: 1.0,
            duration: 450,
            delay,
            easing: Easing.ease,
            useNativeDriver: true,
          }),
          Animated.timing(anim, {
            toValue: 0.2,
            duration: 450,
            easing: Easing.ease,
            useNativeDriver: true,
          }),
        ])
      );
    };

    const a1 = createBarAnim(anim1, 0);
    const a2 = createBarAnim(anim2, 150);
    const a3 = createBarAnim(anim3, 300);

    a1.start();
    a2.start();
    a3.start();

    return () => {
      a1.stop();
      a2.stop();
      a3.stop();
    };
  }, [anim1, anim2, anim3]);

  return (
    <View style={styles.container}>
      <View style={styles.leftGroup}>
        {/* Animated Waveform Bars */}
        <View style={styles.waveform}>
          <Animated.View style={[styles.bar, { transform: [{ scaleY: anim1 }] }]} />
          <Animated.View style={[styles.bar, { transform: [{ scaleY: anim2 }] }]} />
          <Animated.View style={[styles.bar, { transform: [{ scaleY: anim3 }] }]} />
        </View>
        <Text style={styles.text}>{copy.listening}</Text>
      </View>

      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Close listening mode"
        accessibilityHint="Stops voice listening mode"
        onPress={onStopListening}
        style={styles.closeBtn}
      >
        <Ionicons name="close" size={20} color={colors.primary} />
      </Pressable>
    </View>
  );
}

const makeStyles = (colors: ThemeColors) =>
  StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: colors.paleSage,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 16,
    paddingHorizontal: 16,
    paddingVertical: 10,
    marginHorizontal: 16,
    marginBottom: 8,
  },
  leftGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  waveform: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    height: 18,
    width: 18,
    justifyContent: 'center',
  },
  bar: {
    width: 3,
    height: 16,
    backgroundColor: colors.primary,
    borderRadius: 2,
  },
  text: {
    fontFamily: fonts.medium,
    fontSize: 14,
    color: colors.primary,
  },
  closeBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
