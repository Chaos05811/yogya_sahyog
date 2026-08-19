import { CommonActions, createNavigationContainerRef } from '@react-navigation/native';

import type { RootStackParamList } from './types';

export const navigationRef = createNavigationContainerRef<RootStackParamList>();

export function goToAskAI(params?: {
  intent?: 'createPlan' | 'chat' | 'diagnose';
  imageUri?: string;
  s3Key?: string;
  prompt?: string;
}) {
  if (navigationRef.isReady()) {
    navigationRef.navigate('AskAI', params ?? {});
  }
}

export function resetToMain() {
  if (!navigationRef.isReady()) {
    return;
  }
  navigationRef.dispatch(
    CommonActions.reset({
      index: 0,
      routes: [{ name: 'Main' }],
    }),
  );
}

export function resetToLocation() {
  if (!navigationRef.isReady()) {
    return;
  }
  navigationRef.dispatch(
    CommonActions.reset({
      index: 0,
      routes: [{ name: 'Location' }],
    }),
  );
}

export function resetToLogin(languageId: string) {
  if (!navigationRef.isReady()) {
    return;
  }
  navigationRef.dispatch(
    CommonActions.reset({
      index: 0,
      routes: [{ name: 'Login', params: { languageId } }],
    }),
  );
}
