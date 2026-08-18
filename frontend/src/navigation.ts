import { createNavigationContainerRef } from '@react-navigation/native';

import type { RootStackParamList } from './types';

export const navigationRef = createNavigationContainerRef<RootStackParamList>();

export function goToAskAI(params?: {
  intent?: 'createPlan' | 'chat' | 'diagnose';
  imageUri?: string;
  prompt?: string;
}) {
  if (navigationRef.isReady()) {
    navigationRef.navigate('AskAI', params ?? {});
  }
}
