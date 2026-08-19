import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { TAB_BAR_CONTENT_HEIGHT } from '../constants/tabs';
import { goToAskAI } from '../navigation';
import type { ThemeColors } from '../theme/colors';
import { useThemedStyles } from '../theme/ThemeProvider';
import { fonts } from '../theme/typography';

const HIDDEN_ON: string[] = [
  'LanguageSelect',
  'Location',
  'Login',
  'SignUp',
  'ForgotPassword',
  'AskAI',
  'PlanDetail',
  'Profile',
  'ProfileTab',
  'NewsTab',
  'News',
  'KnowledgeTab',
  'Knowledge',
  'FinancialAdvisory',
  'FinancialSupport',
  'FinancialEstimate',
  'GovernmentSchemes',
  'HealthCheckup',
  'FertilizerAdvice',
  'FertilizerRecommendation',
  'PestControl',
  'PestDiagnosisResult',
  'Schemes',
  'Plans',
];

type AskAIFabProps = {
  routeName?: string;
};

export function AskAIFab({ routeName }: AskAIFabProps) {
  const insets = useSafeAreaInsets();
  const styles = useThemedStyles(makeStyles);

  if (!routeName || HIDDEN_ON.includes(routeName)) {
    return null;
  }

  const bottom = Math.max(insets.bottom, 8) + TAB_BAR_CONTENT_HEIGHT + 44;

  return (
    <View pointerEvents="box-none" style={StyleSheet.absoluteFill}>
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
