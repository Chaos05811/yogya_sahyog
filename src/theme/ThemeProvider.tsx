import AsyncStorage from '@react-native-async-storage/async-storage';
import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';

import { THEME_STORAGE_KEY } from '../constants/app';
import { lightColors, paletteFor, type ThemeColors, type ThemeScheme } from './colors';

type ThemeContextValue = {
  scheme: ThemeScheme;
  isDark: boolean;
  colors: ThemeColors;
  setScheme: (scheme: ThemeScheme) => void;
  toggleScheme: () => void;
};

const ThemeContext = createContext<ThemeContextValue | null>(null);

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [scheme, setSchemeState] = useState<ThemeScheme>('light');

  useEffect(() => {
    let active = true;
    AsyncStorage.getItem(THEME_STORAGE_KEY).then((value) => {
      if (active && (value === 'light' || value === 'dark')) {
        setSchemeState(value);
      }
    });
    return () => {
      active = false;
    };
  }, []);

  const value = useMemo<ThemeContextValue>(() => {
    function setScheme(next: ThemeScheme) {
      setSchemeState(next);
      AsyncStorage.setItem(THEME_STORAGE_KEY, next).catch(() => undefined);
    }

    return {
      scheme,
      isDark: scheme === 'dark',
      colors: paletteFor(scheme),
      setScheme,
      toggleScheme: () => setScheme(scheme === 'dark' ? 'light' : 'dark'),
    };
  }, [scheme]);

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useTheme() {
  const ctx = useContext(ThemeContext);
  if (!ctx) {
    return {
      scheme: 'light' as const,
      isDark: false,
      colors: lightColors,
      setScheme: () => undefined,
      toggleScheme: () => undefined,
    };
  }
  return ctx;
}

export function useColors(): ThemeColors {
  return useTheme().colors;
}

export function useThemedStyles<T>(factory: (c: ThemeColors) => T): T {
  const colors = useColors();
  return useMemo(() => factory(colors), [colors, factory]);
}
