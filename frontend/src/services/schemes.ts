import Constants from 'expo-constants';

import { getCurrentUserUuid } from './userStore';

export type SchemeRecord = {
  id: string;
  name: string;
  url: string;
  text: string;
  type?: string;
};

export type SchemesResult = {
  state: string;
  schemes: SchemeRecord[];
};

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

export async function fetchSchemes(): Promise<SchemesResult> {
  const uuid = await getCurrentUserUuid();
  if (!uuid) {
    throw new Error('Save your farm location first.');
  }
  let response: Response;
  try {
    response = await fetch(`${apiBaseUrl()}/schemes?uuid=${encodeURIComponent(uuid)}`, {
      headers: { Accept: 'application/json' },
    });
  } catch {
    throw new Error('Could not reach the server. Start the backend and try again.');
  }
  const body = (await response.json().catch(() => ({}))) as SchemesResult & { error?: string };
  if (!response.ok) {
    throw new Error(body.error || 'Could not load schemes.');
  }
  return {
    state: body.state || '',
    schemes: Array.isArray(body.schemes) ? body.schemes : [],
  };
}
