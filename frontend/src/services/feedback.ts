import Constants from 'expo-constants';

import { getCurrentUserUuid } from './userStore';

function apiBaseUrl(): string {
  const fromEnv = process.env.EXPO_PUBLIC_API_URL?.replace(/\/$/, '');
  if (fromEnv) {
    return fromEnv;
  }

  const hostUri = Constants.expoConfig?.hostUri ?? '';
  const host = hostUri.split(':')[0];
  if (host && host !== 'localhost' && host !== '127.0.0.1') {
    return `http://${host}:3001`;
  }

  return 'http://127.0.0.1:3001';
}

export async function submitFeedback(input: {
  text: string;
  languageId: string;
}): Promise<void> {
  const uuid = await getCurrentUserUuid();
  if (!uuid) {
    throw new Error('Not signed in.');
  }

  const text = input.text.trim();
  if (!text) {
    throw new Error('Feedback text is required.');
  }

  let response: Response;
  try {
    response = await fetch(`${apiBaseUrl()}/feedback`, {
      method: 'POST',
      headers: {
        Accept: 'application/json',
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        uuid,
        text,
        languageId: input.languageId || 'en',
      }),
    });
  } catch {
    throw new Error('Could not reach the server. Start the backend and try again.');
  }

  const body = (await response.json().catch(() => ({}))) as { error?: string };
  if (!response.ok) {
    throw new Error(body.error || 'Could not send feedback.');
  }
}
