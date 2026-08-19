import { Ionicons } from '@expo/vector-icons';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { QuickHelpPageHeader } from '../components/quick-help/QuickHelpPageHeader';
import { TAB_BAR_CONTENT_HEIGHT } from '../constants/tabs';
import type { ThemeColors } from '../theme/colors';
import { spacing } from '../theme/spacing';
import { useColors, useThemedStyles } from '../theme/ThemeProvider';
import { fonts } from '../theme/typography';
import type { HomeStackParamList } from '../types';
import { formatIndianCurrency } from '../utils/financialEstimate';

type Props = NativeStackScreenProps<HomeStackParamList, 'GovernmentSchemes'>;

export function GovernmentSchemesScreen({ navigation, route }: Props) {
  const colors = useColors();
  const styles = useThemedStyles(makeStyles);
  const params = route.params;

  return (
    <View style={styles.screen}>
      <SafeAreaView style={styles.safe} edges={['top']}>
        <QuickHelpPageHeader
          title="Government Schemes"
          subtitle="Find agricultural support relevant to your farm."
          icon={<Ionicons name="ribbon-outline" size={22} color={colors.primary} />}
          onBack={() => navigation.goBack()}
        />
        <View style={styles.body}>
          <Text style={styles.lede}>
            Matching schemes will appear here. Eligibility is not confirmed from this estimate.
          </Text>
          {params?.source === 'financial-support' ? (
            <Text style={styles.context}>
              Saved for later filters
              {params.cropName ? `: ${params.cropName}` : ''}
              {params.estimatedCost != null
                ? ` • estimated ${formatIndianCurrency(params.estimatedCost)}`
                : ''}
              {params.budget != null ? ` • budget ${formatIndianCurrency(params.budget)}` : ''}
              {params.placeName ? ` • ${params.placeName}` : ''}.
            </Text>
          ) : null}
        </View>
      </SafeAreaView>
    </View>
  );
}

const makeStyles = (colors: ThemeColors) =>
  StyleSheet.create({
    screen: {
      flex: 1,
      backgroundColor: colors.ivory,
    },
    safe: {
      flex: 1,
    },
    body: {
      paddingHorizontal: spacing.screen,
      paddingBottom: TAB_BAR_CONTENT_HEIGHT + spacing.lg,
    },
    lede: {
      fontFamily: fonts.body,
      fontSize: 16,
      lineHeight: 24,
      color: colors.text,
    },
    context: {
      marginTop: spacing.md,
      fontFamily: fonts.body,
      fontSize: 14,
      lineHeight: 21,
      color: colors.textMuted,
    },
  });
