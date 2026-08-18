/**
 * Yogya Sahyog — Design Tokens
 * Central theme constants used across all screens.
 */

// ── Colours ──────────────────────────────────────────────────────────────────

import { lightColors } from '../../theme/colors';

/** Static light fallback. Screens should use `useColors()` for dark theme. */
export const Colors = lightColors;

// ── Typography scale ──────────────────────────────────────────────────────────

export const FontSize = {
  heading: 30,
  subheading: 20,
  body: 15,
  inputLabel: 13,
  input: 16,
  button: 17,
  caption: 12,
} as const;

// ── Border radii ──────────────────────────────────────────────────────────────

export const Radius = {
  card: 22,
  input: 14,
  button: 15,
  pill: 50,
  chip: 20,
} as const;

// ── Spacing ───────────────────────────────────────────────────────────────────

export const Spacing = {
  screenH: 24,
  formGap: 14,
  sectionGap: 24,
} as const;

import { Platform } from 'react-native';

export const Fonts = Platform.select({
  ios: {
    sans: 'system-ui',
    serif: 'ui-serif',
    rounded: 'ui-rounded',
    mono: 'ui-monospace',
  },
  default: {
    sans: 'normal',
    serif: 'serif',
    rounded: 'normal',
    mono: 'monospace',
  },
  web: {
    sans: "system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif",
    serif: "Georgia, 'Times New Roman', serif",
    rounded: "'SF Pro Rounded', 'Hiragino Maru Gothic ProN', Meiryo, 'MS PGothic', sans-serif",
    mono: "SFMono-Regular, Menlo, Monaco, Consolas, 'Liberation Mono', 'Courier New', monospace",
  },
});

export function getFontFamily(langId: string, weight: '400' | '600' | '700' = '400') {
  return Platform.select({
    ios: undefined,
    android: 'sans-serif',
    default: undefined,
  });
}
