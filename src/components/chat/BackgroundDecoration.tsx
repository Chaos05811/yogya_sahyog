import React, { useEffect, useRef } from 'react';
import { Animated, Easing, StyleSheet, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import type { ThemeColors } from '../../theme/colors';
import { useColors, useThemedStyles } from '../../theme/ThemeProvider';

export function BackgroundDecoration() {
  const colors = useColors();
  const styles = useThemedStyles(makeStyles);
  const blobAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(blobAnim, {
          toValue: 1,
          duration: 7000,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
        Animated.timing(blobAnim, {
          toValue: 0,
          duration: 7000,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
      ])
    );
    loop.start();
    return () => loop.stop();
  }, [blobAnim]);

  const translateY = blobAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [0, -18],
  });

  const scale = blobAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [1, 1.08],
  });

  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill}>
      {/* Slow floating translucent green background blob */}
      <Animated.View
        style={[
          styles.bgBlob,
          {
            transform: [{ translateY }, { scale }],
          },
        ]}
      />

      {/* Pale leaf watermark near top right corner */}
      <View style={styles.topRightLeaf}>
        <Ionicons name="leaf-outline" size={140} color={colors.watermark} />
      </View>

      {/* Pale leaf watermark near bottom left corner */}
      <View style={styles.bottomLeftLeaf}>
        <Ionicons name="leaf-outline" size={120} color={colors.watermark} />
      </View>
    </View>
  );
}

const makeStyles = (colors: ThemeColors) =>
  StyleSheet.create({
  bgBlob: {
    position: 'absolute',
    top: '25%',
    right: -40,
    width: 220,
    height: 220,
    borderRadius: 110,
    backgroundColor: colors.paleSage,
    opacity: 0.45,
  },
  topRightLeaf: {
    position: 'absolute',
    top: 40,
    right: -25,
    opacity: 0.35,
    transform: [{ rotate: '45deg' }],
  },
  bottomLeftLeaf: {
    position: 'absolute',
    bottom: 120,
    left: -30,
    opacity: 0.3,
    transform: [{ rotate: '-30deg' }],
  },
});
