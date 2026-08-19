export type ThemeScheme = 'light' | 'dark';

export type ThemeColors = {
  primary: string;
  primaryDark: string;
  secondary: string;
  text: string;
  textMuted: string;
  background: string;
  ivory: string;
  surface: string;
  elevatedSurface: string;
  paleSage: string;
  lightGreen: string;
  mutedSage: string;
  saffron: string;
  warning: string;
  border: string;
  error: string;
  selectedCard: string;
  glass: string;
  glassBorder: string;
  lime: string;
  limeDark: string;
  accent: string;
  backgroundMint: string;
  onPrimary: string;
  overlay: string;
  headerLine: string;
  userBubble: string;
  userBubbleBorder: string;
  chipBg: string;
  dangerSoft: string;
  watermark: string;
  /** Auth aliases */
  bg: string;
  mainText: string;
  mutedText: string;
  white: string;
  inputBg: string;
  glowDefault: string;
  glowSelected: string;
};

export const lightColors: ThemeColors = {
  primary: '#075B20',
  primaryDark: '#054318',
  secondary: '#2E7D32',
  text: '#102318',
  textMuted: '#607064',
  background: '#FBFCF7',
  ivory: '#FBFCF7',
  surface: '#FFFFFF',
  elevatedSurface: '#FFFFFF',
  paleSage: '#EAF3E4',
  lightGreen: '#DDEFD5',
  mutedSage: '#8FAE80',
  saffron: '#D98A24',
  warning: '#F28C00',
  border: '#D8E4D5',
  error: '#C43D3D',
  selectedCard: '#F0F7EC',
  glass: 'rgba(16, 58, 50, 0.78)',
  glassBorder: 'rgba(255, 255, 255, 0.28)',
  lime: '#7CBB1A',
  limeDark: '#5E9612',
  accent: '#D98A24',
  backgroundMint: '#EAF3E4',
  onPrimary: '#FFFFFF',
  overlay: 'rgba(16, 35, 24, 0.35)',
  headerLine: '#EEF4EC',
  userBubble: '#DCEBDB',
  userBubbleBorder: '#CCE0CB',
  chipBg: '#F2F7F0',
  dangerSoft: '#FDE8E8',
  watermark: '#E0ECD9',
  bg: '#FBFCF7',
  mainText: '#102318',
  mutedText: '#607064',
  white: '#FFFFFF',
  inputBg: '#FAFCF8',
  glowDefault: '#BFDDB5',
  glowSelected: '#78B66A',
};

export const darkColors: ThemeColors = {
  primary: '#6BCB77',
  primaryDark: '#4E9A58',
  secondary: '#81C784',
  text: '#F3F6EF',
  textMuted: '#AAB8AD',
  background: '#07140C',
  ivory: '#07140C',
  surface: '#102218',
  elevatedSurface: '#162B1F',
  paleSage: '#162B1F',
  lightGreen: '#1A3326',
  mutedSage: '#7A9A78',
  saffron: '#E0A03A',
  warning: '#F28C00',
  border: '#294333',
  error: '#E07070',
  selectedCard: '#243328',
  glass: 'rgba(10, 18, 12, 0.88)',
  glassBorder: 'rgba(255, 255, 255, 0.12)',
  lime: '#7CBB1A',
  limeDark: '#5E9612',
  accent: '#E0A03A',
  backgroundMint: '#1E2C24',
  onPrimary: '#102318',
  overlay: 'rgba(0, 0, 0, 0.55)',
  headerLine: '#294333',
  userBubble: '#1F3A28',
  userBubbleBorder: '#2E5340',
  chipBg: '#162B1F',
  dangerSoft: '#3A2020',
  watermark: '#1C3024',
  bg: '#07140C',
  mainText: '#F3F6EF',
  mutedText: '#AAB8AD',
  white: '#102218',
  inputBg: '#0C1A12',
  glowDefault: '#2A4A32',
  glowSelected: '#3D7A48',
};

/** Light palette. Prefer `useColors()` so dark theme can update. */
export const colors = lightColors;

export function paletteFor(scheme: ThemeScheme): ThemeColors {
  return scheme === 'dark' ? darkColors : lightColors;
}
