import { createNativeStackNavigator } from '@react-navigation/native-stack';

import { ChangeLanguageScreen } from '../screens/ChangeLanguageScreen';
import { ChangePasswordScreen } from '../screens/ChangePasswordScreen';
import { EditProfileScreen } from '../screens/EditProfileScreen';
import { EnrolledSchemeDetailScreen } from '../screens/EnrolledSchemeDetailScreen';
import { EnrolledSchemesScreen } from '../screens/EnrolledSchemesScreen';
import { FarmBudgetScreen } from '../screens/FarmBudgetScreen';
import { FeedbackScreen } from '../screens/FeedbackScreen';
import { ProfileScreen } from '../screens/ProfileScreen';
import { useColors } from '../theme/ThemeProvider';
import type { ProfileStackParamList } from '../types';

const Stack = createNativeStackNavigator<ProfileStackParamList>();

export function ProfileStackNavigator() {
  const colors = useColors();

  return (
    <Stack.Navigator
      screenOptions={{
        headerShown: false,
        animation: 'fade',
        contentStyle: { backgroundColor: colors.background },
      }}
    >
      <Stack.Screen name="ProfileHub" component={ProfileScreen} />
      <Stack.Screen name="EditProfile" component={EditProfileScreen} />
      <Stack.Screen name="ChangeLanguage" component={ChangeLanguageScreen} />
      <Stack.Screen name="ChangePassword" component={ChangePasswordScreen} />
      <Stack.Screen name="EnrolledSchemes" component={EnrolledSchemesScreen} />
      <Stack.Screen name="EnrolledSchemeDetail" component={EnrolledSchemeDetailScreen} />
      <Stack.Screen name="FarmBudget" component={FarmBudgetScreen} />
      <Stack.Screen name="Feedback" component={FeedbackScreen} />
    </Stack.Navigator>
  );
}
