import AsyncStorage from '@react-native-async-storage/async-storage';
import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Animated,
  PanResponder,
  StyleSheet,
  Text,
  View,
  type LayoutChangeEvent,
  type GestureResponderEvent,
  type PanResponderGestureState,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { TAB_BAR_CONTENT_HEIGHT } from '../constants/tabs';
import { goToAskAI } from '../navigation';
import type { ThemeColors } from '../theme/colors';
import { useThemedStyles } from '../theme/ThemeProvider';
import { fonts } from '../theme/typography';

const STORAGE_KEY = 'yogya.askAiFab.edge';
const EDGE_GAP = 12;
const TAP_SLOP = 10;

type EdgePos = { x: number; y: number };

/** Shared placement so every screen’s Ask AI button stays where you left it. */
let sharedPos: EdgePos | null = null;
const posListeners = new Set<(pos: EdgePos) => void>();

function publishPos(pos: EdgePos) {
  sharedPos = pos;
  posListeners.forEach((fn) => fn(pos));
  void AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(pos)).catch(() => undefined);
}

function clamp(n: number, min: number, max: number) {
  return Math.min(max, Math.max(min, n));
}

/** Push a free point onto the nearest border of the host area. */
function snapToBorder(
  x: number,
  y: number,
  fabW: number,
  fabH: number,
  areaW: number,
  areaH: number,
  minY: number,
  maxY: number,
): EdgePos {
  const minX = EDGE_GAP;
  const maxX = Math.max(minX, areaW - fabW - EDGE_GAP);
  const cyMin = minY;
  const cyMax = Math.max(cyMin, maxY);

  let cx = clamp(x, minX, maxX);
  let cy = clamp(y, cyMin, cyMax);

  const dLeft = cx - minX;
  const dRight = maxX - cx;
  const dTop = cy - cyMin;
  const dBottom = cyMax - cy;
  const nearest = Math.min(dLeft, dRight, dTop, dBottom);

  if (nearest === dLeft) {
    cx = minX;
  } else if (nearest === dRight) {
    cx = maxX;
  } else if (nearest === dTop) {
    cy = cyMin;
  } else {
    cy = cyMax;
  }

  return { x: cx, y: cy };
}

type AskAIFabProps = {
  /** Extra clearance above the tab bar. */
  bottomOffset?: number;
};

/** Draggable Ask AI control — drag freely; it docks to the nearest screen edge. */
export function AskAIFab({ bottomOffset = 0 }: AskAIFabProps) {
  const insets = useSafeAreaInsets();
  const styles = useThemedStyles(makeStyles);
  const [area, setArea] = useState({ w: 0, h: 0 });
  const [fabSize, setFabSize] = useState({ w: 112, h: 57 });

  const minY = EDGE_GAP;
  const maxY =
    area.h > 0
      ? area.h -
        fabSize.h -
        Math.max(insets.bottom, 8) -
        TAB_BAR_CONTENT_HEIGHT -
        8 -
        bottomOffset
      : 0;

  const defaultPos = useMemo(() => {
    if (area.w <= 0 || area.h <= 0) {
      return { x: EDGE_GAP, y: EDGE_GAP };
    }
    return {
      x: Math.max(EDGE_GAP, area.w - fabSize.w - EDGE_GAP - 8),
      y: clamp(maxY - 37, minY, Math.max(minY, maxY)),
    };
  }, [area.h, area.w, fabSize.w, maxY, minY]);

  const pos = useRef(new Animated.ValueXY({ x: 0, y: 0 })).current;
  const startPos = useRef<EdgePos>({ x: 0, y: 0 });
  const dragged = useRef(false);

  useEffect(() => {
    if (area.w <= 0 || area.h <= 0 || maxY <= minY) {
      return;
    }

    let active = true;

    function apply(next: EdgePos) {
      if (!active) {
        return;
      }
      const snapped = snapToBorder(
        next.x,
        next.y,
        fabSize.w,
        fabSize.h,
        area.w,
        area.h,
        minY,
        maxY,
      );
      pos.setValue(snapped);
      startPos.current = snapped;
    }

    if (sharedPos) {
      apply(sharedPos);
    } else {
      void AsyncStorage.getItem(STORAGE_KEY)
        .then((raw) => {
          if (!active) {
            return;
          }
          if (raw) {
            try {
              const parsed = JSON.parse(raw) as EdgePos;
              if (typeof parsed?.x === 'number' && typeof parsed?.y === 'number') {
                sharedPos = parsed;
                apply(parsed);
                return;
              }
            } catch {
              // fall through
            }
          }
          apply(defaultPos);
          sharedPos = defaultPos;
        })
        .catch(() => {
          if (active) {
            apply(defaultPos);
            sharedPos = defaultPos;
          }
        });
    }

    const onShared = (next: EdgePos) => apply(next);
    posListeners.add(onShared);
    return () => {
      active = false;
      posListeners.delete(onShared);
    };
  }, [area.h, area.w, defaultPos, fabSize.h, fabSize.w, maxY, minY, pos]);

  const panResponder = useMemo(
    () =>
      PanResponder.create({
        onStartShouldSetPanResponder: () => true,
        onMoveShouldSetPanResponder: (_e, g) =>
          Math.abs(g.dx) > 4 || Math.abs(g.dy) > 4,
        onPanResponderTerminationRequest: () => false,
        onPanResponderGrant: () => {
          dragged.current = false;
          pos.stopAnimation((value) => {
            startPos.current = { x: value.x, y: value.y };
          });
        },
        onPanResponderMove: (_e: GestureResponderEvent, g: PanResponderGestureState) => {
          if (Math.abs(g.dx) > TAP_SLOP || Math.abs(g.dy) > TAP_SLOP) {
            dragged.current = true;
          }
          const nextX = startPos.current.x + g.dx;
          const nextY = startPos.current.y + g.dy;
          pos.setValue({
            x: clamp(nextX, EDGE_GAP, Math.max(EDGE_GAP, area.w - fabSize.w - EDGE_GAP)),
            y: clamp(nextY, minY, Math.max(minY, maxY)),
          });
        },
        onPanResponderRelease: (_e, g) => {
          if (!dragged.current && Math.abs(g.dx) < TAP_SLOP && Math.abs(g.dy) < TAP_SLOP) {
            goToAskAI();
            return;
          }
          const raw = {
            x: startPos.current.x + g.dx,
            y: startPos.current.y + g.dy,
          };
          const snapped = snapToBorder(
            raw.x,
            raw.y,
            fabSize.w,
            fabSize.h,
            area.w,
            area.h,
            minY,
            maxY,
          );
          Animated.spring(pos, {
            toValue: snapped,
            useNativeDriver: false,
            friction: 7,
            tension: 80,
          }).start(() => {
            startPos.current = snapped;
            publishPos(snapped);
          });
        },
      }),
    [area.h, area.w, fabSize.h, fabSize.w, maxY, minY, pos],
  );

  function onAreaLayout(event: LayoutChangeEvent) {
    const { width, height } = event.nativeEvent.layout;
    if (width > 0 && height > 0 && (width !== area.w || height !== area.h)) {
      setArea({ w: width, h: height });
    }
  }

  function onFabLayout(event: LayoutChangeEvent) {
    const { width, height } = event.nativeEvent.layout;
    if (width > 0 && height > 0 && (width !== fabSize.w || height !== fabSize.h)) {
      setFabSize({ w: width, h: height });
    }
  }

  return (
    <View
      pointerEvents="box-none"
      style={StyleSheet.absoluteFill}
      onLayout={onAreaLayout}
    >
      <Animated.View
        {...panResponder.panHandlers}
        onLayout={onFabLayout}
        style={[styles.askFab, { transform: pos.getTranslateTransform() }]}
        accessibilityRole="button"
        accessibilityLabel="Ask AI. Drag to move along the screen edge."
        accessibilityHint="Tap to open Ask AI. Drag to reposition on the border."
      >
        <Text style={styles.askText}>Ask AI</Text>
      </Animated.View>
    </View>
  );
}

const makeStyles = (colors: ThemeColors) =>
  StyleSheet.create({
    askFab: {
      position: 'absolute',
      left: 0,
      top: 0,
      zIndex: 50,
      elevation: 12,
      backgroundColor: colors.primary,
      borderRadius: 25,
      minHeight: 57,
      paddingHorizontal: 23,
      alignItems: 'center',
      justifyContent: 'center',
      shadowColor: colors.text,
      shadowOffset: { width: 0, height: 6 },
      shadowOpacity: 0.18,
      shadowRadius: 10,
    },
    askText: {
      color: colors.onPrimary,
      fontSize: 15,
      fontFamily: fonts.semibold,
    },
  });
