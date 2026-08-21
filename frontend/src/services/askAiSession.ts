import AsyncStorage from '@react-native-async-storage/async-storage';

const LAST_CONVO_KEY = 'yogya.askai.lastConvoid';

let resumedThisProcess = false;

export function shouldResumeLastConvo(): boolean {
  if (resumedThisProcess) {
    return false;
  }
  resumedThisProcess = true;
  return true;
}

export function resetAskAiSession(): void {
  resumedThisProcess = false;
}

export async function getLastConversationId(): Promise<string | null> {
  try {
    const id = await AsyncStorage.getItem(LAST_CONVO_KEY);
    return id || null;
  } catch {
    return null;
  }
}

export async function setLastConversationId(convoid: string): Promise<void> {
  if (!convoid || convoid.startsWith('draft-')) {
    return;
  }
  try {
    await AsyncStorage.setItem(LAST_CONVO_KEY, convoid);
  } catch {
    // ignore
  }
}
