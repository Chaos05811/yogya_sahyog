import Constants from 'expo-constants';

import { getCurrentUserUuid } from './userStore';

export type SchemeRecord = {
  id: string;
  name: string;
  fullName?: string;
  url: string;
  text: string;
  summary?: string;
  benefit?: string;
  eligibility?: string;
  details?: string;
  benefitsFull?: string;
  eligibilityFull?: string;
  exclusions?: string;
  application?: string;
  level?: string;
  schemeType?: string;
  tags?: string;
  type?: string;
  scope?: 'national' | 'state' | string;
  state?: string;
  caste?: string;
};

export type SchemesResult = {
  state: string;
  caste?: string;
  schemes: SchemeRecord[];
  updated_at?: string;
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

export async function fetchSchemes(options?: { refresh?: boolean }): Promise<SchemesResult> {
  const uuid = await getCurrentUserUuid();
  if (!uuid) {
    throw new Error('Save your farm location first.');
  }
  const params = new URLSearchParams({ uuid });
  if (options?.refresh) {
    params.set('refresh', '1');
  }
  let response: Response;
  try {
    response = await fetch(`${apiBaseUrl()}/schemes?${params.toString()}`, {
      headers: { Accept: 'application/json' },
    });
  } catch {
    throw new Error('Could not reach the server. Start the backend and RAG service, then try again.');
  }
  const body = (await response.json().catch(() => ({}))) as SchemesResult & { error?: string };
  if (!response.ok) {
    throw new Error(body.error || 'Could not load schemes.');
  }
  const schemes = (Array.isArray(body.schemes) ? body.schemes : []).filter(
    (item) => item && item.type === 'scheme',
  );
  return {
    state: body.state || '',
    caste: body.caste || '',
    schemes,
    updated_at: body.updated_at,
  };
}
