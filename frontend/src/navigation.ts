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

export function goToKnowledgeDetail(params: {
  topic: string;
  title?: string;
  summary?: string;
  classification?: string;
}) {
  if (!params.topic?.trim() && !params.title?.trim()) {
    return;
  }
  if (navigationRef.isReady()) {
    navigationRef.navigate('KnowledgeDetail', {
      topic: (params.topic || params.title || '').trim(),
      title: params.title?.trim() || undefined,
      summary: params.summary?.trim() || undefined,
      classification: params.classification?.trim() || undefined,
    });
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
