import { useCallback, useEffect, useRef, useState, type RefObject } from 'react';
import {
  Dimensions,
  Keyboard,
  Platform,
  View,
  type KeyboardEvent,
} from 'react-native';

type KeyboardBottomInset = {
  inset: number;
  measureRef: RefObject<View | null>;
  onProbeLayout: () => void;
};

/**
 * Soft-keyboard bottom inset for chat/composer screens.
 *
 * iOS: measure screen coverage against a full-bleed probe View.
 * Android: edge-to-edge / adjustResize is unreliable — if the window did not
 * shrink, fall back to the keyboard event height so the composer lifts.
 */
export function useKeyboardBottomInset(): KeyboardBottomInset {
  const measureRef = useRef<View | null>(null);
  const keyboardTopY = useRef<number | null>(null);
  const keyboardHeight = useRef(0);
  const windowHeightAtRest = useRef(Dimensions.get('window').height);
  const [inset, setInset] = useState(0);

  const applyInset = useCallback((measured: number) => {
    if (Platform.OS !== 'android') {
      setInset(measured);
      return;
    }

    const height = keyboardHeight.current;
    if (height <= 0) {
      setInset(0);
      return;
    }

    const windowH = Dimensions.get('window').height;
    const shrunkBy = Math.max(0, windowHeightAtRest.current - windowH);
    // Window already shrank some/all of the keyboard — only pad what's still covered.
    if (shrunkBy >= 40) {
      setInset(Math.max(0, height - shrunkBy));
      return;
    }

    // Prefer measured overlap; if probe failed (common on Android), use height.
    setInset(Math.max(measured, height));
  }, []);

  const remeasure = useCallback(() => {
    const topY = keyboardTopY.current;
    const node = measureRef.current;
    if (topY == null || keyboardHeight.current <= 0) {
      setInset(0);
      return;
    }
    if (!node) {
      applyInset(0);
      return;
    }
    node.measureInWindow((_x, y, _w, h) => {
      if (typeof y !== 'number' || typeof h !== 'number' || h <= 0) {
        applyInset(0);
        return;
      }
      const bottom = y + h;
      const measured = Math.max(0, Math.round(bottom - topY));
      applyInset(measured);
    });
  }, [applyInset]);

  useEffect(() => {
    const onFrame = (event: KeyboardEvent) => {
      const height = Math.round(event.endCoordinates?.height ?? 0);
      const screenY = event.endCoordinates?.screenY ?? 0;
      if (height <= 0) {
        keyboardTopY.current = null;
        keyboardHeight.current = 0;
        setInset(0);
        return;
      }
      keyboardHeight.current = height;
      keyboardTopY.current = screenY;
      requestAnimationFrame(() => {
        remeasure();
        if (Platform.OS === 'android') {
          // Resize / edge-to-edge layout settles after DidShow.
          setTimeout(remeasure, 32);
          setTimeout(remeasure, 120);
          setTimeout(remeasure, 280);
        }
      });
    };

    const onHide = () => {
      keyboardTopY.current = null;
      keyboardHeight.current = 0;
      windowHeightAtRest.current = Dimensions.get('window').height;
      setInset(0);
    };

    const onDimChange = ({ window }: { window: { height: number } }) => {
      if (keyboardHeight.current <= 0) {
        windowHeightAtRest.current = window.height;
      } else {
        remeasure();
      }
    };

    const dimSub = Dimensions.addEventListener('change', onDimChange);

    const subs =
      Platform.OS === 'ios'
        ? [
            Keyboard.addListener('keyboardWillChangeFrame', onFrame),
            Keyboard.addListener('keyboardWillHide', onHide),
            Keyboard.addListener('keyboardDidHide', onHide),
          ]
        : [
            Keyboard.addListener('keyboardDidShow', onFrame),
            Keyboard.addListener('keyboardDidHide', onHide),
          ];

    return () => {
      dimSub.remove();
      subs.forEach((sub) => sub.remove());
    };
  }, [remeasure]);

  return {
    inset,
    measureRef,
    onProbeLayout: remeasure,
  };
}
