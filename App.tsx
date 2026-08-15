import { DMSerifDisplay_400Regular } from '@expo-google-fonts/dm-serif-display/400Regular';
import { GreatVibes_400Regular } from '@expo-google-fonts/great-vibes';
import { Manrope_400Regular } from '@expo-google-fonts/manrope/400Regular';
import { Manrope_500Medium } from '@expo-google-fonts/manrope/500Medium';
import { Manrope_600SemiBold } from '@expo-google-fonts/manrope/600SemiBold';
import { Manrope_700Bold } from '@expo-google-fonts/manrope/700Bold';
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
import { ForgotPasswordScreen } from './src/screens/ForgotPasswordScreen';
import { HomeScreen } from './src/screens/HomeScreen';
import { LanguageSelectScreen } from './src/screens/LanguageSelectScreen';
import { LocationSelectScreen } from './src/screens/LocationSelectScreen';
import { LoginScreen } from './src/screens/LoginScreen';
import { PlansScreen } from './src/screens/PlansScreen';
import { SignUpScreen } from './src/screens/SignUpScreen';
import { colors } from './src/theme/colors';
import type { RootStackParamList } from './src/types';

const Stack = createNativeStackNavigator<RootStackParamList>();

export default function App() {
  const [routeName, setRouteName] = useState<string>('LanguageSelect');
  const [fontsLoaded] = useFonts({
    Manrope_400Regular,
    Manrope_500Medium,
    Manrope_600SemiBold,
    Manrope_700Bold,
    DMSerifDisplay_400Regular,
    GreatVibes_400Regular,
  });

  if (!fontsLoaded) {
    return null;
  }

  return (
    <SafeAreaProvider>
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
            <Stack.Screen name="Plans" component={PlansScreen} />
            <Stack.Screen name="AskAI" component={AskAIScreen} />
          </Stack.Navigator>
        </NavigationContainer>
        <AskAIFab routeName={routeName} />
      </View>
      <StatusBar style="dark" />
    </SafeAreaProvider>
  );
}
