import { DMSerifDisplay_400Regular } from '@expo-google-fonts/dm-serif-display/400Regular';
import { GreatVibes_400Regular } from '@expo-google-fonts/great-vibes';
import { Manrope_400Regular } from '@expo-google-fonts/manrope/400Regular';
import { Manrope_500Medium } from '@expo-google-fonts/manrope/500Medium';
import { Manrope_600SemiBold } from '@expo-google-fonts/manrope/600SemiBold';
import { Manrope_700Bold } from '@expo-google-fonts/manrope/700Bold';
import { Oswald_600SemiBold } from '@expo-google-fonts/oswald/600SemiBold';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { useFonts } from 'expo-font';
import { StatusBar } from 'expo-status-bar';
import { useState } from 'react';
import { View } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { AskAIFab } from './src/components/AskAIFab';
import { navigationRef } from './src/navigation';
import { AskAIScreen } from './src/screens/AskAIScreen';
import {
  FertilizerAdviceScreen,
  FinancialAdvisoryScreen,
  HealthCheckupScreen,
  PestControlScreen,
} from './src/screens/ComingSoonScreen';
import { ForgotPasswordScreen } from './src/screens/ForgotPasswordScreen';
import { HomeScreen } from './src/screens/HomeScreen';
import { LanguageSelectScreen } from './src/screens/LanguageSelectScreen';
import { LocationSelectScreen } from './src/screens/LocationSelectScreen';
import { LoginScreen } from './src/screens/LoginScreen';
import { PlanDetailScreen } from './src/screens/PlanDetailScreen';
import { PlansScreen } from './src/screens/PlansScreen';
import { ProfileScreen } from './src/screens/ProfileScreen';
import { SignUpScreen } from './src/screens/SignUpScreen';
import { ThemeProvider, useTheme } from './src/theme/ThemeProvider';
import type { RootStackParamList } from './src/types';

const Stack = createNativeStackNavigator<RootStackParamList>();

function AppShell() {
  const [routeName, setRouteName] = useState<string>('LanguageSelect');
  const { colors, isDark } = useTheme();

  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      <NavigationContainer
        ref={navigationRef}
        onStateChange={() => {
          setRouteName(navigationRef.getCurrentRoute()?.name ?? 'LanguageSelect');
        }}
      >
        <Stack.Navigator
          initialRouteName="LanguageSelect"
          screenOptions={{ headerShown: false, animation: 'fade' }}
        >
          <Stack.Screen name="LanguageSelect" component={LanguageSelectScreen} />
          <Stack.Screen name="Login" component={LoginScreen} />
          <Stack.Screen name="SignUp" component={SignUpScreen} />
          <Stack.Screen name="ForgotPassword" component={ForgotPasswordScreen} />
          <Stack.Screen name="Location" component={LocationSelectScreen} />
          <Stack.Screen name="Home" component={HomeScreen} />
          <Stack.Screen name="Profile" component={ProfileScreen} />
          <Stack.Screen name="Plans" component={PlansScreen} />
          <Stack.Screen name="PlanDetail" component={PlanDetailScreen} />
          <Stack.Screen name="AskAI" component={AskAIScreen} />
          <Stack.Screen name="FinancialAdvisory" component={FinancialAdvisoryScreen} />
          <Stack.Screen name="HealthCheckup" component={HealthCheckupScreen} />
          <Stack.Screen name="FertilizerAdvice" component={FertilizerAdviceScreen} />
          <Stack.Screen name="PestControl" component={PestControlScreen} />
        </Stack.Navigator>
      </NavigationContainer>
      <AskAIFab routeName={routeName} />
      <StatusBar style={isDark ? 'light' : 'dark'} />
    </View>
  );
}

export default function App() {
  const [fontsLoaded] = useFonts({
    Manrope_400Regular,
    Manrope_500Medium,
    Manrope_600SemiBold,
    Manrope_700Bold,
    DMSerifDisplay_400Regular,
    GreatVibes_400Regular,
    Oswald_600SemiBold,
  });

  if (!fontsLoaded) {
    return null;
  }

  return (
    <ThemeProvider>
      <SafeAreaProvider>
        <AppShell />
      </SafeAreaProvider>
    </ThemeProvider>
  );
}
