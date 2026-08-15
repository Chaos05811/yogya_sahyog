import { Pressable, StyleSheet, Text } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { goToAskAI } from '../navigation';
import { colors } from '../theme/colors';
import { fonts } from '../theme/typography';
import type { RootStackParamList } from '../types';

const HIDDEN_ON: Array<keyof RootStackParamList> = [
  'LanguageSelect',
  'Location',
  'Login',
  'SignUp',
  'ForgotPassword',
  'AskAI',
];

type AskAIFabProps = {
  routeName?: string;
};

export function AskAIFab({ routeName }: AskAIFabProps) {
  const insets = useSafeAreaInsets();

  if (!routeName || HIDDEN_ON.includes(routeName as keyof RootStackParamList)) {
    return null;
  }

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel="Ask AI"
      onPress={goToAskAI}
      style={[styles.fab, { bottom: Math.max(insets.bottom, 16) + 44 }]}
    >
      <Text style={styles.fabText}>Ask AI</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  fab: {
    position: 'absolute',
    right: 20,
    zIndex: 50,
    elevation: 12,
    backgroundColor: colors.primary,
    borderRadius: 28,
    minHeight: 60,
    paddingHorizontal: 26,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: colors.text,
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.18,
    shadowRadius: 10,
  },
  fabText: {
    color: colors.surface,
    fontSize: 18,
    fontFamily: fonts.semibold,
  },
});
