import { Ionicons } from '@expo/vector-icons';
import { useEffect, useRef, useState } from 'react';
import {
  AccessibilityInfo,
  Animated,
  Pressable,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';
import Svg, { Path } from 'react-native-svg';

import type { ThemeColors } from '../../theme/colors';
import { useColors, useThemedStyles } from '../../theme/ThemeProvider';
import { fonts } from '../../theme/typography';
import type { CropGrowthStage } from '../../types/fertilizer';

export type JourneyStageId = 'now' | 'check' | 'review';

type JourneyStage = {
  id: JourneyStageId;
  timing: string;
  timingNarrow: string;
  action: string;
  icon: keyof typeof Ionicons.glyphMap;
  accessibilityLabel: string;
  panelTitle: string;
  panelBody: string;
};

const STAGES: JourneyStage[] = [
  {
    id: 'now',
    timing: 'Now',
    timingNarrow: 'Now',
    action: 'Confirm quantity',
    icon: 'checkbox-outline',
    accessibilityLabel: 'Application stage: Now',
    panelTitle: 'What to do now',
    panelBody: 'Confirm the correct fertilizer quantity before applying it.',
  },
  {
    id: 'check',
    timing: 'In 10–15 days',
    timingNarrow: '10–15 days',
    action: 'Check growth',
    icon: 'leaf-outline',
    accessibilityLabel: 'Application stage: In 10 to 15 days',
    panelTitle: 'Check the crop',
    panelBody: 'Look at crop colour and growth before adding more nutrients.',
  },
  {
    id: 'review',
    timing: 'Before grain formation',
    timingNarrow: 'Before grain',
    action: 'Review need',
    icon: 'calendar-outline',
    accessibilityLabel: 'Application stage: Before grain formation',
    panelTitle: 'Review again',
    panelBody: 'Check whether the crop needs further nutrient support.',
  },
];

type HorizontalNutrientJourneyProps = {
  growthStage: CropGrowthStage;
};

export function defaultJourneyStage(growthStage: CropGrowthStage): JourneyStageId {
  if (growthStage === 'fruiting') {
    return 'review';
  }
  if (growthStage === 'flowering') {
    return 'check';
  }
  return 'now';
}

export function HorizontalNutrientJourney({ growthStage }: HorizontalNutrientJourneyProps) {
  const colors = useColors();
  const styles = useThemedStyles(makeStyles);
  const { width } = useWindowDimensions();
  const narrow = width < 360;
  const nodeSize = narrow ? 38 : 40;
  const iconSize = narrow ? 16 : 18;
  const initial = defaultJourneyStage(growthStage);
  const [selected, setSelected] = useState<JourneyStageId>(initial);
  const introDone = useRef(false);

  const lineProgress = useRef(new Animated.Value(0)).current;
  const nodeOpacities = useRef([
    new Animated.Value(0),
    new Animated.Value(0),
    new Animated.Value(0),
  ]).current;
  const nodeScales = useRef([
    new Animated.Value(0.72),
    new Animated.Value(0.72),
    new Animated.Value(0.72),
  ]).current;
  const pulse = useRef(new Animated.Value(1)).current;
  const panelOpacity = useRef(new Animated.Value(0)).current;
  const panelY = useRef(new Animated.Value(8)).current;

  const selectedIndex = STAGES.findIndex((stage) => stage.id === selected);
  const selectedStage = STAGES[selectedIndex] ?? STAGES[0];

  function fillFor(index: number): number {
    return index / 2;
  }

  useEffect(() => {
    let cancelled = false;
    AccessibilityInfo.isReduceMotionEnabled().then((reduce) => {
      if (cancelled) {
        return;
      }
      if (reduce) {
        lineProgress.setValue(fillFor(selectedIndex));
        nodeOpacities.forEach((value) => value.setValue(1));
        nodeScales.forEach((value) => value.setValue(1));
        panelOpacity.setValue(1);
        panelY.setValue(0);
        introDone.current = true;
        return;
      }

      Animated.timing(lineProgress, {
        toValue: fillFor(selectedIndex),
        duration: 600,
        useNativeDriver: true,
      }).start(() => {
        if (cancelled) {
          return;
        }
        Animated.stagger(
          170,
          nodeOpacities.map((opacity, index) =>
            Animated.parallel([
              Animated.timing(opacity, {
                toValue: 1,
                duration: 180,
                useNativeDriver: true,
              }),
              Animated.timing(nodeScales[index], {
                toValue: 1,
                duration: 180,
                useNativeDriver: true,
              }),
            ]),
          ),
        ).start(() => {
          if (cancelled) {
            return;
          }
          Animated.sequence([
            Animated.timing(pulse, {
              toValue: 1.1,
              duration: 160,
              useNativeDriver: true,
            }),
            Animated.timing(pulse, {
              toValue: 1,
              duration: 160,
              useNativeDriver: true,
            }),
          ]).start();
          Animated.parallel([
            Animated.timing(panelOpacity, {
              toValue: 1,
              duration: 220,
              useNativeDriver: true,
            }),
            Animated.timing(panelY, {
              toValue: 0,
              duration: 220,
              useNativeDriver: true,
            }),
          ]).start(() => {
            introDone.current = true;
          });
        });
      });
    });

    return () => {
      cancelled = true;
    };
    // Intro should run once for the first selected stage.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function selectStage(id: JourneyStageId) {
    if (id === selected) {
      return;
    }
    const nextIndex = STAGES.findIndex((stage) => stage.id === id);
    Animated.parallel([
      Animated.timing(panelOpacity, {
        toValue: 0,
        duration: 120,
        useNativeDriver: true,
      }),
      Animated.timing(panelY, {
        toValue: 8,
        duration: 120,
        useNativeDriver: true,
      }),
    ]).start(() => {
      setSelected(id);
      panelY.setValue(10);
      Animated.parallel([
        Animated.timing(lineProgress, {
          toValue: fillFor(nextIndex),
          duration: 220,
          useNativeDriver: true,
        }),
        Animated.timing(panelOpacity, {
          toValue: 1,
          duration: 220,
          useNativeDriver: true,
        }),
        Animated.timing(panelY, {
          toValue: 0,
          duration: 220,
          useNativeDriver: true,
        }),
      ]).start();
    });
  }

  return (
    <View style={styles.wrap}>
      <View pointerEvents="none" style={styles.art}>
        <Svg width="100%" height={88} viewBox="0 0 320 88">
          <Path
            d="M12 58 C 70 18, 120 78, 180 42 S 280 18, 312 52"
            stroke={colors.mutedSage}
            strokeWidth="1.4"
            fill="none"
          />
          <Path
            d="M90 42 L 108 28 M 150 50 L 168 32 M 220 40 L 236 24"
            stroke={colors.mutedSage}
            strokeWidth="1"
            fill="none"
          />
        </Svg>
      </View>

      <View style={styles.timingRow}>
        {STAGES.map((stage) => (
          <Text key={`t-${stage.id}`} style={styles.timing} numberOfLines={2}>
            {stage.timingNarrow}
          </Text>
        ))}
      </View>

      <View style={[styles.nodeRow, { height: nodeSize }]}>
        <View style={styles.lineTrack} pointerEvents="none">
          <View style={styles.lineFuture} />
          <Animated.View
            style={[
              styles.lineCurrent,
              {
                transform: [{ scaleX: lineProgress }],
              },
            ]}
          />
        </View>
        {STAGES.map((stage, index) => {
          const active = stage.id === selected;
          return (
            <Pressable
              key={stage.id}
              accessibilityRole="button"
              accessibilityLabel={stage.accessibilityLabel}
              accessibilityState={{ selected: active }}
              onPress={() => selectStage(stage.id)}
              style={styles.nodeHit}
            >
              <Animated.View
                style={{
                  opacity: nodeOpacities[index],
                  transform: [
                    { scale: active ? Animated.multiply(nodeScales[index], pulse) : nodeScales[index] },
                  ],
                }}
              >
                <View
                  style={[
                    styles.node,
                    {
                      width: nodeSize,
                      height: nodeSize,
                      borderRadius: nodeSize / 2,
                      backgroundColor: active ? colors.primary : colors.paleSage,
                    },
                  ]}
                >
                  <Ionicons
                    name={stage.icon}
                    size={iconSize}
                    color={active ? colors.onPrimary : colors.textMuted}
                  />
                </View>
              </Animated.View>
            </Pressable>
          );
        })}
      </View>

      <View style={styles.actionRow}>
        {STAGES.map((stage) => (
          <Text key={`a-${stage.id}`} style={styles.action} numberOfLines={2}>
            {stage.action}
          </Text>
        ))}
      </View>

      <Animated.View
        style={[
          styles.selectedInstruction,
          {
            opacity: panelOpacity,
            transform: [{ translateY: panelY }],
          },
        ]}
      >
        <Text style={styles.panelTitle}>{selectedStage.panelTitle}</Text>
        <Text style={styles.panelBody} numberOfLines={3}>
          {selectedStage.panelBody}
        </Text>
      </Animated.View>
    </View>
  );
}

const makeStyles = (colors: ThemeColors) =>
  StyleSheet.create({
    wrap: {
      position: 'relative',
    },
    art: {
      position: 'absolute',
      left: 0,
      right: 0,
      top: 8,
      height: 88,
      opacity: 0.06,
    },
    timingRow: {
      flexDirection: 'row',
      minHeight: 34,
      alignItems: 'flex-end',
    },
    timing: {
      flex: 1,
      textAlign: 'center',
      fontFamily: fonts.semibold,
      fontSize: 12,
      lineHeight: 17,
      color: colors.primary,
      marginBottom: 10,
    },
    nodeRow: {
      flexDirection: 'row',
      alignItems: 'center',
      position: 'relative',
    },
    lineTrack: {
      position: 'absolute',
      left: '16.6%',
      right: '16.6%',
      height: 2,
      justifyContent: 'center',
    },
    lineFuture: {
      height: 2,
      borderRadius: 999,
      backgroundColor: colors.paleSage,
    },
    lineCurrent: {
      position: 'absolute',
      left: 0,
      right: 0,
      height: 2,
      borderRadius: 999,
      backgroundColor: colors.primary,
      transformOrigin: 'left center',
    },
    nodeHit: {
      flex: 1,
      alignItems: 'center',
      justifyContent: 'center',
      minHeight: 44,
    },
    node: {
      alignItems: 'center',
      justifyContent: 'center',
    },
    actionRow: {
      flexDirection: 'row',
      marginTop: 10,
    },
    action: {
      flex: 1,
      minWidth: 0,
      textAlign: 'center',
      fontFamily: fonts.medium,
      fontSize: 13,
      lineHeight: 18,
      color: colors.text,
    },
    selectedInstruction: {
      marginTop: 18,
      paddingHorizontal: 14,
      paddingVertical: 13,
      borderRadius: 12,
      backgroundColor: colors.paleSage,
    },
    panelTitle: {
      fontFamily: fonts.semibold,
      fontSize: 16,
      color: colors.primary,
      marginBottom: 5,
    },
    panelBody: {
      fontFamily: fonts.body,
      fontSize: 14,
      lineHeight: 20,
      color: colors.text,
    },
  });
