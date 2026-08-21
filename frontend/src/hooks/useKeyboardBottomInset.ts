import { useCallback, useEffect, useRef, useState, type RefObject } from 'react';
import { Keyboard, Platform, View, type KeyboardEvent } from 'react-native';

type KeyboardBottomInset = {
  inset: number;
  measureRef: RefObject<View | null>;
  onProbeLayout: () => void;
};

/**
 * Soft-keyboard bottom inset measured against a full-bleed probe View.
 *
 * Attach `measureRef` to an absolutely filled View inside the screen root.
 * Call `onProbeLayout` from that View's `onLayout` so Android resize
 * recalculates after the window shrinks (avoids double padding).
 *
 * Pair with `softwareKeyboardLayoutMode: "resize"`.
 */
export function useKeyboardBottomInset(): KeyboardBottomInset {
  const measureRef = useRef<View | null>(null);
  const keyboardTopY = useRef<number | null>(null);
  const [inset, setInset] = useState(0);

  const remeasure = useCallback(() => {
    const topY = keyboardTopY.current;
    const node = measureRef.current;
    if (topY == null) {
      setInset(0);
      return;
    }
    if (!node) {
      return;
    }
    node.measureInWindow((_x, y, _w, h) => {
      const bottom = y + h;
      setInset(Math.max(0, Math.round(bottom - topY)));
    });
  }, []);

  useEffect(() => {
    const onFrame = (event: KeyboardEvent) => {
      const height = Math.round(event.endCoordinates?.height ?? 0);
      const screenY = event.endCoordinates?.screenY ?? 0;
      if (height <= 0) {
        keyboardTopY.current = null;
        setInset(0);
        return;
      }
      keyboardTopY.current = screenY;
      requestAnimationFrame(() => {
        remeasure();
        // Android resize can land after DidShow — settle the inset.
        if (Platform.OS === 'android') {
          setTimeout(remeasure, 32);
          setTimeout(remeasure, 120);
        }
      });
    };

    const onHide = () => {
      keyboardTopY.current = null;
      setInset(0);
    };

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
      subs.forEach((sub) => sub.remove());
    };
  }, [remeasure]);

  return {
    inset,
    measureRef,
    onProbeLayout: remeasure,
  };
}
