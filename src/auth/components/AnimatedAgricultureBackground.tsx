import React, { useEffect, useRef } from 'react';
import {
  Animated,
  Easing,
  StyleSheet,
  View,
  useWindowDimensions,
} from 'react-native';
import { Colors } from '../constants/theme';

/**
 * AnimatedAgricultureBackground
 *
 * Rich decorative background layer for all auth screens.
 *
 * Layer order (back to front):
 *  1. Base warm ivory background (#FBFCF7)
 *  2. Contour line arcs
 *  3. Soft floating green blob (multi-circle diffused blur simulation) & subtle secondary blob
 *  4. Botanical branch lines & mandala ring
 *  5. Drifting leaf outlines
 *
 * All layers: pointerEvents="none" — nothing blocks inputs or scrolling.
 */
export default function AnimatedAgricultureBackground() {
  const { width: W, height: H } = useWindowDimensions();

  // Primary Floating Green Blob positions & scale
  const blobX = useRef(new Animated.Value(W * 0.20)).current;
  const blobY = useRef(new Animated.Value(-10)).current;
  const blobScale = useRef(new Animated.Value(1)).current;
  const blobOpacity = useRef(new Animated.Value(1)).current;

  // Secondary subtle blob
  const secBlobY = useRef(new Animated.Value(0)).current;

  // Leaf drift & Mandala rotation
  const leaf1X = useRef(new Animated.Value(0)).current;
  const leaf2Y = useRef(new Animated.Value(0)).current;
  const mandalaRot = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    const sinEase = Easing.inOut(Easing.sin);

    // 1. Primary Blob 4-position loop (~26 seconds total)
    const P1 = { x: W * 0.20, y: -10, scale: 1.0, opacity: 1.0 };
    const P2 = { x: -W * 0.22, y: H * 0.25, scale: 1.07, opacity: 0.88 };
    const P3 = { x: W * 0.18, y: H * 0.50, scale: 0.93, opacity: 0.98 };
    const P4 = { x: -W * 0.05, y: H * 0.12, scale: 1.04, opacity: 0.90 };

    const moveStep = (
      targetX: number,
      targetY: number,
      targetScale: number,
      targetOpacity: number,
      duration: number
    ) =>
      Animated.parallel([
        Animated.timing(blobX, { toValue: targetX, duration, easing: sinEase, useNativeDriver: true }),
        Animated.timing(blobY, { toValue: targetY, duration, easing: sinEase, useNativeDriver: true }),
        Animated.timing(blobScale, { toValue: targetScale, duration, easing: sinEase, useNativeDriver: true }),
        Animated.timing(blobOpacity, { toValue: targetOpacity, duration, easing: sinEase, useNativeDriver: true }),
      ]);

    const primaryLoop = Animated.loop(
      Animated.sequence([
        moveStep(P2.x, P2.y, P2.scale, P2.opacity, 6500),
        moveStep(P3.x, P3.y, P3.scale, P3.opacity, 7000),
        moveStep(P4.x, P4.y, P4.scale, P4.opacity, 6500),
        moveStep(P1.x, P1.y, P1.scale, P1.opacity, 6000),
      ])
    );

    // 2. Secondary blob counter-float (~14s loop)
    const secondaryLoop = Animated.loop(
      Animated.sequence([
        Animated.timing(secBlobY, { toValue: -28, duration: 7000, easing: sinEase, useNativeDriver: true }),
        Animated.timing(secBlobY, { toValue: 0, duration: 7000, easing: sinEase, useNativeDriver: true }),
      ])
    );

    // 3. Leaf drift
    const slowLoop = (val: Animated.Value, to: number, dur: number) =>
      Animated.loop(
        Animated.sequence([
          Animated.timing(val, { toValue: to, duration: dur, easing: sinEase, useNativeDriver: true }),
          Animated.timing(val, { toValue: 0, duration: dur, easing: sinEase, useNativeDriver: true }),
        ])
      );

    const l1 = slowLoop(leaf1X, 16, 12000);
    const l2 = slowLoop(leaf2Y, -18, 14500);

    // Mandala: 360° rotation over 120s
    const mandala = Animated.loop(
      Animated.timing(mandalaRot, {
        toValue: 1,
        duration: 120000,
        useNativeDriver: true,
      })
    );

    primaryLoop.start();
    secondaryLoop.start();
    l1.start();
    l2.start();
    mandala.start();

    return () => {
      primaryLoop.stop();
      secondaryLoop.stop();
      l1.stop();
      l2.stop();
      mandala.stop();
    };
  }, [blobX, blobY, blobScale, blobOpacity, secBlobY, leaf1X, leaf2Y, mandalaRot, W, H]);

  const mandalaDeg = mandalaRot.interpolate({
    inputRange: [0, 1],
    outputRange: ['0deg', '360deg'],
  });

  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="none">
      {/* Layer 1: Warm ivory base background */}
      <View style={[StyleSheet.absoluteFill, { backgroundColor: Colors.bg }]} />

      {/* Layer 2: Contour line arcs */}
      <View style={[styles.contourArc, styles.contourArc1]} />
      <View style={[styles.contourArc, styles.contourArc2]} />

      {/* Layer 3: Floating Green Blobs */}
      {/* Main floating green blob (3 concentric soft circles) */}
      <Animated.View
        style={[
          styles.blobContainer,
          {
            transform: [
              { translateX: blobX },
              { translateY: blobY },
              { scale: blobScale },
            ],
            opacity: blobOpacity,
          },
        ]}
      >
        <View style={styles.blobOuter} />
        <View style={styles.blobMiddle} />
        <View style={styles.blobInner} />
      </Animated.View>

      {/* Secondary smaller pale-sage blob near bottom left */}
      <Animated.View
        style={[
          styles.secBlobContainer,
          { transform: [{ translateY: secBlobY }] },
        ]}
      >
        <View style={styles.secBlobOuter} />
        <View style={styles.secBlobInner} />
      </Animated.View>

      {/* Layer 4: Botanical branch & Mandala ring */}
      <View style={styles.branchContainer}>
        <View style={[styles.branchLine, styles.branchLine1]} />
        <View style={[styles.branchLine, styles.branchLine2]} />
        <View style={[styles.branchLine, styles.branchLine3]} />
        <View style={[styles.branchLeaf, styles.branchLeaf1]} />
        <View style={[styles.branchLeaf, styles.branchLeaf2]} />
        <View style={[styles.branchLeaf, styles.branchLeaf3]} />
      </View>

      <Animated.View
        style={[
          styles.mandala,
          { transform: [{ rotate: mandalaDeg }] },
        ]}
      >
        <View style={styles.mandalaRing1} />
        <View style={styles.mandalaRing2} />
        <View style={styles.mandalaRing3} />
      </Animated.View>

      {/* Layer 5: Drifting leaf outlines */}
      <Animated.View
        style={[
          styles.leaf,
          styles.leaf1,
          { transform: [{ translateX: leaf1X }, { rotate: '-22deg' }] },
        ]}
      />
      <Animated.View
        style={[
          styles.leaf,
          styles.leaf2,
          { transform: [{ translateY: leaf2Y }, { rotate: '35deg' }] },
        ]}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  // Contour arcs
  contourArc: {
    position: 'absolute',
    borderWidth: 1,
    borderColor: Colors.primary,
    borderRadius: 999,
  },
  contourArc1: {
    top: '25%',
    left: -80,
    width: 220,
    height: 220,
    opacity: 0.04,
  },
  contourArc2: {
    top: '18%',
    right: -60,
    width: 180,
    height: 180,
    opacity: 0.035,
  },

  // Main 3-circle diffused blob (~240px total size)
  blobContainer: {
    position: 'absolute',
    top: 30,
    left: '25%',
    width: 240,
    height: 240,
    alignItems: 'center',
    justifyContent: 'center',
  },
  blobOuter: {
    position: 'absolute',
    width: 240,
    height: 240,
    borderRadius: 120,
    backgroundColor: '#9FE08F',
    opacity: 0.18,
  },
  blobMiddle: {
    position: 'absolute',
    width: 180,
    height: 180,
    borderRadius: 90,
    backgroundColor: '#8BD879',
    opacity: 0.22,
  },
  blobInner: {
    position: 'absolute',
    width: 120,
    height: 120,
    borderRadius: 60,
    backgroundColor: '#70C65C',
    opacity: 0.28,
  },

  // Secondary blob (~140px) near bottom opposite edge
  secBlobContainer: {
    position: 'absolute',
    bottom: 60,
    left: -35,
    width: 140,
    height: 140,
    alignItems: 'center',
    justifyContent: 'center',
  },
  secBlobOuter: {
    position: 'absolute',
    width: 140,
    height: 140,
    borderRadius: 70,
    backgroundColor: '#9FE08F',
    opacity: 0.18,
  },
  secBlobInner: {
    position: 'absolute',
    width: 90,
    height: 90,
    borderRadius: 45,
    backgroundColor: '#70C65C',
    opacity: 0.25,
  },

  // Botanical branch
  branchContainer: {
    position: 'absolute',
    top: '30%',
    right: -10,
    width: 60,
    height: 180,
    opacity: 0.08,
  },
  branchLine: {
    position: 'absolute',
    backgroundColor: Colors.primary,
    borderRadius: 2,
  },
  branchLine1: { width: 2, height: 120, right: 18, top: 0 },
  branchLine2: { width: 2, height: 70, right: 22, top: 30, transform: [{ rotate: '-30deg' }] },
  branchLine3: { width: 2, height: 55, right: 14, top: 50, transform: [{ rotate: '25deg' }] },
  branchLeaf: {
    position: 'absolute',
    borderWidth: 1,
    borderColor: Colors.primary,
    borderRadius: 999,
  },
  branchLeaf1: { width: 24, height: 36, right: 0, top: 20, transform: [{ rotate: '-40deg' }] },
  branchLeaf2: { width: 20, height: 30, right: 26, top: 55, transform: [{ rotate: '20deg' }] },
  branchLeaf3: { width: 18, height: 28, right: 4, top: 80, transform: [{ rotate: '-15deg' }] },

  // Mandala ring
  mandala: {
    position: 'absolute',
    bottom: -90,
    left: -90,
    width: 220,
    height: 220,
    alignItems: 'center',
    justifyContent: 'center',
    opacity: 0.07,
  },
  mandalaRing1: {
    position: 'absolute',
    width: 220,
    height: 220,
    borderRadius: 110,
    borderWidth: 1,
    borderColor: Colors.primary,
  },
  mandalaRing2: {
    position: 'absolute',
    width: 160,
    height: 160,
    borderRadius: 80,
    borderWidth: 1,
    borderColor: Colors.primary,
  },
  mandalaRing3: {
    position: 'absolute',
    width: 100,
    height: 100,
    borderRadius: 50,
    borderWidth: 1.5,
    borderColor: Colors.primary,
  },

  // Drifting leaf outlines
  leaf: {
    position: 'absolute',
    borderWidth: 1.5,
    borderColor: Colors.primary,
    borderRadius: 999,
  },
  leaf1: {
    top: '15%',
    right: 28,
    width: 46,
    height: 72,
    opacity: 0.09,
  },
  leaf2: {
    top: '55%',
    left: 16,
    width: 38,
    height: 60,
    opacity: 0.07,
  },
});

