import React, { useEffect, useRef } from 'react';
import { Animated, Easing, StyleSheet, View, useWindowDimensions } from 'react-native';

import { useColors } from '../../../theme/ThemeProvider';

export default function BackgroundAnimation() {
  const { width: W } = useWindowDimensions();
  const colors = useColors();
  const driftA = useRef(new Animated.Value(0)).current;
  const driftB = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    const slowEase = Easing.inOut(Easing.sin);
    const loopA = Animated.loop(
      Animated.sequence([
        Animated.timing(driftA, {
          toValue: 1,
          duration: 36000,
          easing: slowEase,
          useNativeDriver: true,
        }),
        Animated.timing(driftA, {
          toValue: 0,
          duration: 36000,
          easing: slowEase,
          useNativeDriver: true,
        }),
      ]),
    );
    const loopB = Animated.loop(
      Animated.sequence([
        Animated.timing(driftB, {
          toValue: 1,
          duration: 42000,
          easing: slowEase,
          useNativeDriver: true,
        }),
        Animated.timing(driftB, {
          toValue: 0,
          duration: 42000,
          easing: slowEase,
          useNativeDriver: true,
        }),
      ]),
    );

    loopA.start();
    loopB.start();

    return () => {
      loopA.stop();
      loopB.stop();
    };
  }, [driftA, driftB]);

  const aY = driftA.interpolate({ inputRange: [0, 1], outputRange: [0, 12] });
  const aX = driftA.interpolate({ inputRange: [0, 1], outputRange: [0, -8] });
  const bY = driftB.interpolate({ inputRange: [0, 1], outputRange: [0, -10] });
  const bX = driftB.interpolate({ inputRange: [0, 1], outputRange: [0, 8] });

  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="none">
      <View style={[StyleSheet.absoluteFill, { backgroundColor: colors.background }]} />

      <Animated.View
        style={[
          styles.mush,
          styles.mushOne,
          { width: W * 0.58, height: W * 0.5, transform: [{ translateY: aY }, { translateX: aX }] },
        ]}
      />
      <Animated.View
        style={[
          styles.mush,
          styles.mushTwo,
          { width: W * 0.46, height: W * 0.42, transform: [{ translateY: bY }, { translateX: bX }] },
        ]}
      />
      <Animated.View
        style={[
          styles.mush,
          styles.mushThree,
          { width: W * 0.32, height: W * 0.3, transform: [{ translateY: bY }] },
        ]}
      />
      <Animated.View
        style={[
          styles.mush,
          styles.mushFour,
          {
            width: W * 0.4,
            height: W * 0.36,
            transform: [{ translateY: aY }, { translateX: bX }],
          },
        ]}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  mush: {
    position: 'absolute',
  },
  mushOne: {
    top: -40,
    right: -70,
    backgroundColor: 'rgba(159, 224, 143, 0.28)',
    borderTopLeftRadius: 160,
    borderTopRightRadius: 90,
    borderBottomLeftRadius: 130,
    borderBottomRightRadius: 180,
  },
  mushTwo: {
    top: 90,
    right: -50,
    backgroundColor: 'rgba(139, 216, 121, 0.22)',
    borderTopLeftRadius: 120,
    borderTopRightRadius: 70,
    borderBottomLeftRadius: 150,
    borderBottomRightRadius: 80,
  },
  mushThree: {
    top: 20,
    right: 80,
    backgroundColor: 'rgba(232, 244, 220, 0.7)',
    borderTopLeftRadius: 90,
    borderTopRightRadius: 50,
    borderBottomLeftRadius: 70,
    borderBottomRightRadius: 110,
  },
  mushFour: {
    bottom: 40,
    left: -60,
    backgroundColor: 'rgba(234, 243, 228, 0.8)',
    borderTopLeftRadius: 80,
    borderTopRightRadius: 140,
    borderBottomLeftRadius: 160,
    borderBottomRightRadius: 70,
  },
});
