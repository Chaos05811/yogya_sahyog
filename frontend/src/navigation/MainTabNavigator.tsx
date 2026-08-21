import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';

import { AppTabBar } from '../components/AppTabBar';
import { KnowledgeScreen } from '../screens/KnowledgeScreen';
import { NewsScreen } from '../screens/NewsScreen';
import { useColors } from '../theme/ThemeProvider';
import type { MainTabParamList } from '../types';
import { HomeStackNavigator } from './HomeStackNavigator';
import { ProfileStackNavigator } from './ProfileStackNavigator';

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
      <Tab.Screen name="ProfileTab" component={ProfileStackNavigator} />
    </Tab.Navigator>
  );
}
