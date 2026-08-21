import { Audio, type AVPlaybackSource } from 'expo-av';
import { BlurView } from 'expo-blur';
import { useEffect, useMemo, useRef } from 'react';
import {
  Animated,
  Easing,
  Modal,
  Platform,
  StyleSheet,
  Text,
  Vibration,
  View,
  useWindowDimensions,
} from 'react-native';
import Svg, { Path } from 'react-native-svg';

import { fonts } from '../theme/typography';

type LeafVariant = 0 | 1 | 2;

type LeafConfig = {
  id: number;
  variant: LeafVariant;
  /** Start X as fraction of screen width (0–1). */
  startX: number;
  /** Sideways drift in px while rising. */
  driftX: number;
  startRotate: number;
  spin: number;
  scale: number;
  delay: number;
  duration: number;
};

export type LeafCelebrationAnimationProps = {
  trigger: boolean;
  onComplete?: () => void;
  /** How many leaves (default 28 — denser shower for farmers). */
  leafCount?: number;
  /** Overall speed. 1 = ~3s. Higher = faster. */
  speed?: number;
  title?: string;
  subtitle?: string;
  enableHaptics?: boolean;
  enableSound?: boolean;
  muted?: boolean;
  /**
   * Plug your chime when ready:
   *   soundSource={require('../assets/sounds/leaf-celebration.mp3')}
   */
  soundSource?: AVPlaybackSource | null;
  onCelebrateStart?: () => void;
};

/** Yogya Sahyog greens — forest, sage, lime. */
const LEAF_COLORS = ['#075B20', '#2E7D32', '#7CBB1A'] as const;

function LeafSvg({ variant, color, size }: { variant: LeafVariant; color: string; size: number }) {
  // Three farm-friendly leaf silhouettes (lightweight paths).
  const d =
    variant === 0
      ? 'M12 2 C6 9 4 15 12 22 C20 15 18 9 12 2 Z'
      : variant === 1
        ? 'M12 1 C5 8 5 15 12 23 C19 15 19 8 12 1 Z'
        : 'M5 13 C9 3 15 3 19 13 C15 22 9 22 5 13 Z';

  const vein =
    variant === 2 ? 'M12 5 L12 20' : 'M12 5 L12 19';

  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Path d={d} fill={color} opacity={0.94} />
      <Path d={vein} stroke="rgba(251,252,247,0.4)" strokeWidth={1.3} fill="none" strokeLinecap="round" />
    </Svg>
  );
}

function hapticSoft() {
  try {
    if (Platform.OS === 'ios') {
      Vibration.vibrate(12);
    } else if (Platform.OS === 'android') {
      Vibration.vibrate(14);
    }
  } catch {
    // No vibrator.
  }
}

function hapticSuccess() {
  try {
    if (Platform.OS === 'ios') {
      Vibration.vibrate([0, 16, 36, 22]);
    } else if (Platform.OS === 'android') {
      Vibration.vibrate([0, 24, 40, 24]);
    }
  } catch {
    // No vibrator.
  }
}

async function stopSound(sound: Audio.Sound | null) {
  if (!sound) {
    return;
  }
  try {
    await sound.stopAsync();
  } catch {
    // ignore
  }
  try {
    await sound.unloadAsync();
  } catch {
    // ignore
  }
}

function RisingLeaf({
  config,
  screenWidth,
  screenHeight,
  play,
}: {
  config: LeafConfig;
  screenWidth: number;
  screenHeight: number;
  play: boolean;
}) {
  const progress = useRef(new Animated.Value(0)).current;
  const color = LEAF_COLORS[config.variant];
  const size = 16 + config.scale * 16;

  useEffect(() => {
    if (!play) {
      progress.setValue(0);
      return;
    }
    const anim = Animated.timing(progress, {
      toValue: 1,
      duration: config.duration,
      delay: config.delay,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: true,
    });
    anim.start();
    return () => anim.stop();
  }, [play, config.delay, config.duration, progress]);

  const translateY = progress.interpolate({
    inputRange: [0, 1],
    outputRange: [screenHeight * 0.06, -screenHeight * 1.08],
  });
  const translateX = progress.interpolate({
    inputRange: [0, 0.45, 1],
    outputRange: [0, config.driftX * 0.5, config.driftX],
  });
  const rotate = progress.interpolate({
    inputRange: [0, 1],
    outputRange: [`${config.startRotate}deg`, `${config.startRotate + config.spin}deg`],
  });
  const opacity = progress.interpolate({
    inputRange: [0, 0.08, 0.7, 1],
    outputRange: [0, 1, 0.88, 0],
  });

  return (
    <Animated.View
      pointerEvents="none"
      style={[
        styles.leaf,
        {
          left: config.startX * screenWidth - size / 2,
          bottom: 0,
          opacity,
          transform: [{ translateY }, { translateX }, { rotate }, { scale: config.scale }],
        },
      ]}
    >
      <LeafSvg variant={config.variant} color={color} size={size} />
    </Animated.View>
  );
}

function buildLeafConfigs(count: number, speed: number): LeafConfig[] {
  const speedSafe = Math.max(0.4, Math.min(2.2, speed));
  return Array.from({ length: count }, (_, id) => {
    // Mix columns so the shower fills the screen, not one cluster.
    const lane = (id % 8) / 7;
    const jitter = (Math.random() - 0.5) * 0.1;
    return {
      id,
      variant: (id % 3) as LeafVariant,
      startX: Math.min(0.94, Math.max(0.06, lane + jitter)),
      driftX: (Math.random() - 0.5) * 110,
      startRotate: (Math.random() - 0.5) * 55,
      spin: (Math.random() - 0.5) * 160,
      scale: 0.72 + Math.random() * 0.7,
      delay: Math.random() * (1100 / speedSafe),
      duration: (1900 + Math.random() * 1400) / speedSafe,
    };
  });
}

/**
 * Full-screen rising leaf shower — farm-themed celebration.
 *
 * Usage:
 *   <LeafCelebrationAnimation
 *     trigger={showCelebration}
 *     onComplete={() => setShowCelebration(false)}
 *     leafCount={28}
 *     soundSource={require('../assets/sounds/leaf-celebration.mp3')}
 *   />
 */
export function LeafCelebrationAnimation({
  trigger,
  onComplete,
  leafCount = 28,
  speed = 1,
  title = 'Well Done!',
  subtitle = 'All field tasks complete',
  enableHaptics = true,
  enableSound = true,
  muted = false,
  soundSource = null,
  onCelebrateStart,
}: LeafCelebrationAnimationProps) {
  const { width, height } = useWindowDimensions();
  const overlayOpacity = useRef(new Animated.Value(0)).current;
  const badgeScale = useRef(new Animated.Value(0.84)).current;
  const badgeOpacity = useRef(new Animated.Value(0)).current;
  const soundRef = useRef<Audio.Sound | null>(null);
  const finishedRef = useRef(false);

  const leaves = useMemo(
    () => (trigger ? buildLeafConfigs(leafCount, speed) : []),
    // Fresh spray each trigger.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [trigger, leafCount, speed],
  );

  useEffect(() => {
    if (!trigger) {
      finishedRef.current = false;
      overlayOpacity.setValue(0);
      badgeScale.setValue(0.84);
      badgeOpacity.setValue(0);
      void stopSound(soundRef.current);
      soundRef.current = null;
      return;
    }

    finishedRef.current = false;
    onCelebrateStart?.();

    // Soft vibration as leaves begin rising.
    if (enableHaptics) {
      hapticSoft();
    }

    // Optional celebration sound — respects silent mode + muted prop.
    if (enableSound && !muted && soundSource) {
      void (async () => {
        try {
          await Audio.setAudioModeAsync({
            playsInSilentModeIOS: false,
            staysActiveInBackground: false,
            shouldDuckAndroid: true,
            playThroughEarpieceAndroid: false,
          });
          const { sound } = await Audio.Sound.createAsync(soundSource, {
            shouldPlay: true,
            volume: 0.75,
            isLooping: false,
          });
          soundRef.current = sound;
        } catch {
          // Missing asset / device mute — animation still runs.
        }
      })();
    }

    const totalMs = Math.round(3200 / Math.max(0.4, Math.min(2.2, speed)));

    Animated.timing(overlayOpacity, {
      toValue: 1,
      duration: 260,
      useNativeDriver: true,
    }).start();

    // Badge appears shortly after leaves start; stronger success haptic.
    Animated.sequence([
      Animated.delay(420),
      Animated.parallel([
        Animated.spring(badgeScale, {
          toValue: 1,
          friction: 6,
          tension: 100,
          useNativeDriver: true,
        }),
        Animated.timing(badgeOpacity, {
          toValue: 1,
          duration: 300,
          useNativeDriver: true,
        }),
      ]),
    ]).start(() => {
      if (enableHaptics) {
        hapticSuccess();
      }
    });

    const endTimer = setTimeout(() => {
      void (async () => {
        const sound = soundRef.current;
        soundRef.current = null;
        if (sound) {
          try {
            await sound.setVolumeAsync(0);
          } catch {
            // ignore
          }
          await stopSound(sound);
        }
      })();

      Animated.parallel([
        Animated.timing(overlayOpacity, {
          toValue: 0,
          duration: 400,
          useNativeDriver: true,
        }),
        Animated.timing(badgeOpacity, {
          toValue: 0,
          duration: 300,
          useNativeDriver: true,
        }),
      ]).start(({ finished }) => {
        if (finished && !finishedRef.current) {
          finishedRef.current = true;
          onComplete?.();
        }
      });
    }, totalMs);

    return () => {
      clearTimeout(endTimer);
      void stopSound(soundRef.current);
      soundRef.current = null;
    };
  }, [
    trigger,
    speed,
    enableHaptics,
    enableSound,
    muted,
    soundSource,
    onCelebrateStart,
    onComplete,
    overlayOpacity,
    badgeScale,
    badgeOpacity,
  ]);

  return (
    <Modal visible={trigger} transparent animationType="none" statusBarTranslucent>
      <View style={styles.root} pointerEvents="box-none">
        <Animated.View style={[StyleSheet.absoluteFill, { opacity: overlayOpacity }]}>
          <BlurView intensity={30} tint="dark" style={StyleSheet.absoluteFill} />
          <View style={styles.dim} />
        </Animated.View>

        <View style={styles.leafLayer} pointerEvents="none">
          {leaves.map((leaf) => (
            <RisingLeaf
              key={`${leaf.id}-${trigger}`}
              config={leaf}
              screenWidth={width}
              screenHeight={height}
              play={trigger}
            />
          ))}
        </View>

        <Animated.View
          pointerEvents="none"
          style={[
            styles.badgeWrap,
            {
              opacity: badgeOpacity,
              transform: [{ scale: badgeScale }],
            },
          ]}
        >
          <View style={styles.badge}>
            <View style={styles.badgeIconWrap}>
              <LeafSvg variant={0} color="#075B20" size={28} />
            </View>
            <Text style={styles.badgeTitle}>{title}</Text>
            {subtitle ? <Text style={styles.badgeSubtitle}>{subtitle}</Text> : null}
          </View>
        </Animated.View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  dim: {
    ...StyleSheet.absoluteFillObject,
    // Soft forest tint — matches Yogya primary greens.
    backgroundColor: 'rgba(7, 45, 22, 0.52)',
  },
  leafLayer: {
    ...StyleSheet.absoluteFillObject,
    overflow: 'hidden',
  },
  leaf: {
    position: 'absolute',
  },
  badgeWrap: {
    ...StyleSheet.absoluteFillObject,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 28,
  },
  badge: {
    minWidth: 230,
    maxWidth: 320,
    alignItems: 'center',
    backgroundColor: 'rgba(251, 252, 247, 0.97)',
    borderRadius: 22,
    paddingVertical: 22,
    paddingHorizontal: 28,
    borderWidth: 1.5,
    borderColor: 'rgba(124, 187, 26, 0.45)',
    shadowColor: '#075B20',
    shadowOffset: { width: 0, height: 12 },
    shadowOpacity: 0.25,
    shadowRadius: 20,
    elevation: 10,
  },
  badgeIconWrap: {
    marginBottom: 8,
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: '#EAF3E4',
    alignItems: 'center',
    justifyContent: 'center',
  },
  badgeTitle: {
    fontFamily: fonts.bold,
    fontSize: 22,
    color: '#075B20',
    textAlign: 'center',
  },
  badgeSubtitle: {
    marginTop: 6,
    fontFamily: fonts.medium,
    fontSize: 14,
    color: '#607064',
    textAlign: 'center',
  },
});
