/**
 * Yogya Sahyog — Design Tokens
 * Central theme constants used across all screens.
 */

// ── Colours ──────────────────────────────────────────────────────────────────

export const Colors = {
  /** Warm ivory background */
  bg: '#FBFCF7',
  /** Deep government green */
  primary: '#075B20',
  /** Secondary green */
  secondary: '#2E7D32',
  /** Main readable text */
  mainText: '#102318',
  /** Muted / supporting text */
  mutedText: '#607064',
  /** Pale sage — card/chip backgrounds */
  paleSage: '#EAF3E4',
  /** Light green — subtle fills */
  lightGreen: '#DDEFD5',
  /** Border colour */
  border: '#D8E4D5',
  /** Error / validation red */
  error: '#C43D3D',
  /** Saffron accent (small use only) */
  saffron: '#D98A24',
  /** Pure white */
  white: '#FFFFFF',
  /** Input background */
  inputBg: '#FAFCF8',
  /** Card glow default — pale green */
  glowDefault: '#BFDDB5',
  /** Card glow selected — medium soft green */
  glowSelected: '#78B66A',

  // Legacy Expo template support
  light: {
    text: '#11181C',
    background: '#fff',
    tint: '#0a7ea4',
    icon: '#687076',
    tabIconDefault: '#687076',
    tabIconSelected: '#0a7ea4',
  },
  dark: {
    text: '#ECEDEE',
    background: '#151718',
    tint: '#fff',
    icon: '#9BA1A6',
    tabIconDefault: '#9BA1A6',
    tabIconSelected: '#fff',
  },
} as const;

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
