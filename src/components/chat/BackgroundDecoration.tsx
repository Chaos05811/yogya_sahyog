import React, { useEffect, useRef } from 'react';
import { Animated, Easing, StyleSheet, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors } from '../../theme/colors';

export function BackgroundDecoration() {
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
        <Ionicons name="leaf-outline" size={140} color="#E0ECD9" />
      </View>

      {/* Pale leaf watermark near bottom left corner */}
      <View style={styles.bottomLeftLeaf}>
        <Ionicons name="leaf-outline" size={120} color="#E4EFE0" />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  bgBlob: {
    position: 'absolute',
    top: '25%',
    right: -40,
    width: 220,
    height: 220,
    borderRadius: 110,
    backgroundColor: '#EAF3E4',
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
