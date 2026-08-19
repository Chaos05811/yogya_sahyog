import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';

import { AppTabBar } from '../components/AppTabBar';
import { KnowledgeScreen } from '../screens/KnowledgeScreen';
import { NewsScreen } from '../screens/NewsScreen';
import { ProfileScreen } from '../screens/ProfileScreen';
import { useColors } from '../theme/ThemeProvider';
import type { MainTabParamList } from '../types';
import { HomeStackNavigator } from './HomeStackNavigator';

const Tab = createBottomTabNavigator<MainTabParamList>();

export function MainTabNavigator() {
  const colors = useColors();

  return (
    <Tab.Navigator
      tabBar={(props) => <AppTabBar {...props} />}
      screenOptions={{
        headerShown: false,
        tabBarHideOnKeyboard: true,
        sceneStyle: { backgroundColor: colors.background },
      }}
    >
      <Tab.Screen name="HomeTab" component={HomeStackNavigator} />
      <Tab.Screen name="NewsTab" component={NewsScreen} />
      <Tab.Screen name="KnowledgeTab" component={KnowledgeScreen} />
      <Tab.Screen name="ProfileTab" component={ProfileScreen} />
    </Tab.Navigator>
  );
}
