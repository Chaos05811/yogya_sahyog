import { createNativeStackNavigator } from '@react-navigation/native-stack';

import {
  FinancialAdvisoryScreen,
  HealthCheckupScreen,
} from '../screens/ComingSoonScreen';
import { FertilizerAdviceScreen } from '../screens/FertilizerAdviceScreen';
import { FertilizerRecommendationScreen } from '../screens/FertilizerRecommendationScreen';
import { FinancialEstimateScreen } from '../screens/FinancialEstimateScreen';
import { FinancialSupportScreen } from '../screens/FinancialSupportScreen';
import { GovernmentSchemesScreen } from '../screens/GovernmentSchemesScreen';
import { HomeScreen } from '../screens/HomeScreen';
import { PlanDetailScreen } from '../screens/PlanDetailScreen';
import { PlansScreen } from '../screens/PlansScreen';
import { ResultScreen } from '../screens/ResultScreen';
import { PestDiagnosisScreen } from '../screens/PestDiagnosisScreen';
import { PestDiagnosisResultScreen } from '../screens/PestDiagnosisResultScreen';
import { SchemesScreen } from '../screens/SchemesScreen';
import { useColors } from '../theme/ThemeProvider';
import type { HomeStackParamList } from '../types';

const Stack = createNativeStackNavigator<HomeStackParamList>();

export function HomeStackNavigator() {
  const colors = useColors();

  return (
    <Stack.Navigator
      screenOptions={{
        headerShown: false,
        animation: 'fade',
        contentStyle: { backgroundColor: colors.background },
      }}
    >
      <Stack.Screen name="Home" component={HomeScreen} />
      <Stack.Screen name="Plans" component={PlansScreen} />
      <Stack.Screen name="PlanDetail" component={PlanDetailScreen} />
      <Stack.Screen name="Result" component={ResultScreen} />
      <Stack.Screen name="FinancialAdvisory" component={FinancialAdvisoryScreen} />
      <Stack.Screen name="FinancialSupport" component={FinancialSupportScreen} />
      <Stack.Screen name="FinancialEstimate" component={FinancialEstimateScreen} />
      <Stack.Screen name="GovernmentSchemes" component={GovernmentSchemesScreen} />
      <Stack.Screen name="HealthCheckup" component={HealthCheckupScreen} />
      <Stack.Screen name="FertilizerAdvice" component={FertilizerAdviceScreen} />
      <Stack.Screen name="FertilizerRecommendation" component={FertilizerRecommendationScreen} />
      <Stack.Screen name="PestControl" component={PestDiagnosisScreen} />
      <Stack.Screen name="PestDiagnosisResult" component={PestDiagnosisResultScreen} />
      <Stack.Screen name="Schemes" component={SchemesScreen} />
    </Stack.Navigator>
  );
}
