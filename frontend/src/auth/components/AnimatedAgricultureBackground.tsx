import React from 'react';
import { StyleSheet, View, useWindowDimensions } from 'react-native';
import { useColors, useThemedStyles } from '../../theme/ThemeProvider';
import type { ThemeColors } from '../../theme/colors';

/**
 * Static decorative background for auth screens.
 * Blobs stay at their start position — no movement.
 */
export default function AnimatedAgricultureBackground() {
  const Colors = useColors();
  const styles = useThemedStyles(makeStyles);
  const { width: W } = useWindowDimensions();

  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="none">
      <View style={[StyleSheet.absoluteFill, { backgroundColor: Colors.bg }]} />

      <View style={[styles.contourArc, styles.contourArc1]} />
      <View style={[styles.contourArc, styles.contourArc2]} />

      <View
        style={[
          styles.blobContainer,
          { transform: [{ translateX: W * 0.2 }, { translateY: -10 }] },
        ]}
      >
        <View style={styles.blobOuter} />
        <View style={styles.blobMiddle} />
        <View style={styles.blobInner} />
      </View>

      <View style={styles.secBlobContainer}>
        <View style={styles.secBlobOuter} />
        <View style={styles.secBlobInner} />
      </View>

      <View style={styles.branchContainer}>
        <View style={[styles.branchLine, styles.branchLine1]} />
        <View style={[styles.branchLine, styles.branchLine2]} />
        <View style={[styles.branchLine, styles.branchLine3]} />
        <View style={[styles.branchLeaf, styles.branchLeaf1]} />
        <View style={[styles.branchLeaf, styles.branchLeaf2]} />
        <View style={[styles.branchLeaf, styles.branchLeaf3]} />
      </View>

      <View style={styles.mandala}>
        <View style={styles.mandalaRing1} />
        <View style={styles.mandalaRing2} />
        <View style={styles.mandalaRing3} />
      </View>

      <View style={[styles.leaf, styles.leaf1, { transform: [{ rotate: '-22deg' }] }]} />
      <View style={[styles.leaf, styles.leaf2, { transform: [{ rotate: '35deg' }] }]} />
    </View>
  );
}

const makeStyles = (Colors: ThemeColors) =>
  StyleSheet.create({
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
