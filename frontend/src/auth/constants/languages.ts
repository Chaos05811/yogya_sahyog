/**
 * Yogya Sahyog — Language options
 */

export type Language = {
  id: string;
  label: string;
  nativeLabel: string;
};

export const LANGUAGES: Language[] = [
  { id: 'en', label: 'English', nativeLabel: 'English' },
  { id: 'hi', label: 'Hindi', nativeLabel: 'हिन्दी' },
  { id: 'gu', label: 'Gujarati', nativeLabel: 'ગુજરાતી' },
  { id: 'other', label: 'Any other', nativeLabel: 'Any other' },
];
