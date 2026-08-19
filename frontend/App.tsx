import { DMSerifDisplay_400Regular } from '@expo-google-fonts/dm-serif-display/400Regular';
import { GreatVibes_400Regular } from '@expo-google-fonts/great-vibes';
import { Manrope_400Regular } from '@expo-google-fonts/manrope/400Regular';
import { Manrope_500Medium } from '@expo-google-fonts/manrope/500Medium';
import { Manrope_600SemiBold } from '@expo-google-fonts/manrope/600SemiBold';
import { Manrope_700Bold } from '@expo-google-fonts/manrope/700Bold';
import { Oswald_600SemiBold } from '@expo-google-fonts/oswald/600SemiBold';
import { DarkTheme, DefaultTheme, NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { useFonts } from 'expo-font';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useState } from 'react';
import { View } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { AskAIFab } from './src/components/AskAIFab';
import { navigationRef } from './src/navigation';
import { MainTabNavigator } from './src/navigation/MainTabNavigator';
import { AskAIScreen } from './src/screens/AskAIScreen';
import { ForgotPasswordScreen } from './src/screens/ForgotPasswordScreen';
import { LanguageSelectScreen } from './src/screens/LanguageSelectScreen';
import { LocationSelectScreen } from './src/screens/LocationSelectScreen';
import { LoginScreen } from './src/screens/LoginScreen';
import { SignUpScreen } from './src/screens/SignUpScreen';
import { getSessionUser } from './src/services/firebaseAuth';
import { hasFinishedLocationSetup } from './src/services/userStore';
import { ThemeProvider, useTheme } from './src/theme/ThemeProvider';
import type { RootStackParamList } from './src/types';

const Stack = createNativeStackNavigator<RootStackParamList>();

function AppShell() {
  const [routeName, setRouteName] = useState<string>('LanguageSelect');
  const [initialRoute, setInitialRoute] = useState<keyof RootStackParamList | null>(null);
  const { colors, isDark, ready } = useTheme();
  const navTheme = isDark ? DarkTheme : DefaultTheme;

  useEffect(() => {
    let active = true;
    getSessionUser()
      .then((user) => {
        if (!active) {
          return;
        }
        if (!user) {
          setInitialRoute('LanguageSelect');
          setRouteName('LanguageSelect');
          return;
        }
        const next = hasFinishedLocationSetup(user) ? 'Main' : 'Location';
        setInitialRoute(next);
        setRouteName(next);
      })
      .catch(() => {
        if (active) {
          setInitialRoute('LanguageSelect');
          setRouteName('LanguageSelect');
        }
      });
    return () => {
      active = false;
    };
  }, []);

  if (!ready || !initialRoute) {
    return <View style={{ flex: 1, backgroundColor: colors.background }} />;
  }

  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      <NavigationContainer
        ref={navigationRef}
        theme={{
          ...navTheme,
          colors: {
            ...navTheme.colors,
            primary: colors.primary,
            background: colors.background,
            card: colors.surface,
            text: colors.text,
            border: colors.border,
            notification: colors.saffron,
          },
        }}
        onStateChange={() => {
          setRouteName(navigationRef.getCurrentRoute()?.name ?? 'LanguageSelect');
        }}
      >
        <Stack.Navigator
          initialRouteName={initialRoute}
          screenOptions={{
            headerShown: false,
            animation: 'fade',
            contentStyle: { backgroundColor: colors.background },
          }}
        >
          <Stack.Screen name="LanguageSelect" component={LanguageSelectScreen} />
          <Stack.Screen name="Login" component={LoginScreen} />
          <Stack.Screen name="SignUp" component={SignUpScreen} />
          <Stack.Screen name="ForgotPassword" component={ForgotPasswordScreen} />
          <Stack.Screen name="Location" component={LocationSelectScreen} />
          <Stack.Screen name="Main" component={MainTabNavigator} />
          <Stack.Screen name="AskAI" component={AskAIScreen} />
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
