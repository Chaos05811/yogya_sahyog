import { Ionicons } from '@expo/vector-icons';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { goToAskAI } from '../navigation';
import type { ThemeColors } from '../theme/colors';
import { useColors, useThemedStyles } from '../theme/ThemeProvider';
import { fonts } from '../theme/typography';
import type { RootStackParamList } from '../types';

const HIDDEN_ON: Array<keyof RootStackParamList> = [
  'LanguageSelect',
  'Location',
  'Login',
  'SignUp',
  'ForgotPassword',
  'AskAI',
  'PlanDetail',
  'Profile',
  'FinancialAdvisory',
  'HealthCheckup',
  'FertilizerAdvice',
  'PestControl',
];

type AskAIFabProps = {
  routeName?: string;
};

export function AskAIFab({ routeName }: AskAIFabProps) {
  const insets = useSafeAreaInsets();
  const colors = useColors();
  const styles = useThemedStyles(makeStyles);

  if (!routeName || HIDDEN_ON.includes(routeName as keyof RootStackParamList)) {
    return null;
  }

  const bottom = Math.max(insets.bottom, 16) + 44;
  const showPlus = routeName === 'Plans';

  return (
    <View pointerEvents="box-none" style={StyleSheet.absoluteFill}>
      {showPlus ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Create a new plan"
          onPress={() => goToAskAI({ intent: 'createPlan' })}
          style={[styles.plusFab, { bottom }]}
        >
          <Ionicons name="add" size={32} color={colors.primary} />
        </Pressable>
      ) : null}

      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Ask AI"
        onPress={() => goToAskAI({ intent: 'chat' })}
        style={[styles.askFab, { bottom }]}
      >
        <Text style={styles.askText}>Ask AI</Text>
      </Pressable>
    </View>
  );
}

const makeStyles = (colors: ThemeColors) =>
  StyleSheet.create({
  plusFab: {
    position: 'absolute',
    left: 20,
    zIndex: 50,
    elevation: 12,
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: colors.paleSage,
    borderWidth: 1.5,
    borderColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: colors.text,
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.14,
    shadowRadius: 10,
  },
  askFab: {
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
  askText: {
    color: colors.onPrimary,
    fontSize: 18,
    fontFamily: fonts.semibold,
  },
});
