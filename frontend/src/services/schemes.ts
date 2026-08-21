import Constants from 'expo-constants';

import { translateTexts } from './speech';
import { getCurrentUserUuid, getLanguageId } from './userStore';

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

/** Fields shown on list cards — translate these first. */
const CARD_FIELDS: Array<keyof SchemeRecord> = [
  'name',
  'fullName',
  'summary',
  'benefit',
  'eligibility',
];

/** Extra fields for detail modal. */
const DETAIL_FIELDS: Array<keyof SchemeRecord> = [
  'details',
  'benefitsFull',
  'eligibilityFull',
  'exclusions',
  'application',
  'text',
];

/** Max strings per Google Translate request (keeps payloads reliable). */
const CHUNK_SIZE = 16;
/** Truncate very long fields so a single scheme cannot blow the request. */
const MAX_FIELD_CHARS = 800;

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

function clip(value: string): string {
  const trimmed = value.trim();
  if (trimmed.length <= MAX_FIELD_CHARS) {
    return trimmed;
  }
  return `${trimmed.slice(0, MAX_FIELD_CHARS)}…`;
}

async function translateFieldMap(
  schemes: SchemeRecord[],
  fields: Array<keyof SchemeRecord>,
  languageId: string,
): Promise<SchemeRecord[]> {
  const payload: string[] = [];
  const map: Array<{ index: number; field: keyof SchemeRecord }> = [];

  schemes.forEach((scheme, index) => {
    fields.forEach((field) => {
      const value = scheme[field];
      if (typeof value === 'string' && value.trim()) {
        map.push({ index, field });
        payload.push(clip(value));
      }
    });
  });

  if (!payload.length) {
    return schemes.map((scheme) => ({ ...scheme }));
  }

  const translated: string[] = new Array(payload.length);
  for (let start = 0; start < payload.length; start += CHUNK_SIZE) {
    const slice = payload.slice(start, start + CHUNK_SIZE);
    try {
      const part = await translateTexts(slice, languageId, 'en');
      part.forEach((value, offset) => {
        translated[start + offset] = value;
      });
    } catch (error) {
      console.warn(
        '[translateSchemeBatch] chunk failed',
        error instanceof Error ? error.message : error,
      );
      slice.forEach((value, offset) => {
        translated[start + offset] = value;
      });
    }
  }

  const next = schemes.map((scheme) => ({ ...scheme }));
  map.forEach((item, i) => {
    const value = translated[i];
    if (typeof value === 'string' && value.trim()) {
      next[item.index] = {
        ...next[item.index],
        [item.field]: value,
      };
    }
  });
  return next;
}

/** Fetch schemes in English. Call `translateSchemeBatch` progressively for Indic UI. */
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
    (item) => item && (item.type === 'scheme' || !item.type),
  );
  return {
    state: body.state || '',
    caste: body.caste || '',
    schemes,
    updated_at: body.updated_at,
  };
}

/** Search any scheme in the RAG catalogue (full DB — not only eligible tops). */
export async function searchSchemes(question: string): Promise<{ question: string; schemes: SchemeRecord[] }> {
  const q = question.trim();
  if (!q) {
    return { question: '', schemes: [] };
  }
  let response: Response;
  try {
    response = await fetch(`${apiBaseUrl()}/schemes/search`, {
      method: 'POST',
      headers: { Accept: 'application/json', 'Content-Type': 'application/json' },
      body: JSON.stringify({ question: q, top_k: 24 }),
    });
  } catch {
    throw new Error('Could not reach the server. Start the backend and RAG service, then try again.');
  }
  const body = (await response.json().catch(() => ({}))) as {
    question?: string;
    schemes?: SchemeRecord[];
    error?: string;
  };
  if (!response.ok) {
    throw new Error(body.error || 'Could not search schemes.');
  }
  const schemes = (Array.isArray(body.schemes) ? body.schemes : []).filter(
    (item) => item && (item.type === 'scheme' || !item.type) && (item.name || item.text),
  );
  return { question: body.question || q, schemes };
}

/**
 * Translate a small batch of schemes (progressive UI).
 * `mode: 'card'` = list fields only; `'full'` = card + detail fields.
 */
export async function translateSchemeBatch(
  schemes: SchemeRecord[],
  languageId?: string,
  mode: 'card' | 'full' = 'card',
): Promise<SchemeRecord[]> {
  if (!schemes.length) {
    return schemes;
  }
  const lang = languageId || (await getLanguageId());
  if (lang === 'en') {
    return schemes.map((scheme) => ({ ...scheme }));
  }

  const fields = mode === 'full' ? [...CARD_FIELDS, ...DETAIL_FIELDS] : CARD_FIELDS;
  return translateFieldMap(schemes, fields, lang);
}
