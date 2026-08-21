import Constants from 'expo-constants';
import * as FileSystem from 'expo-file-system/legacy';

import type { PestDiagnoseResponse } from '../types/pest';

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

/** CNN leaf classify + LLM disease/treatment explanation (Quick Help). */
export async function diagnosePestFromImage(localUri: string): Promise<PestDiagnoseResponse> {
  const image_base64 = await FileSystem.readAsStringAsync(localUri, {
    encoding: 'base64',
  });
  const mime = localUri.toLowerCase().endsWith('.png') ? 'image/png' : 'image/jpeg';

  let response: Response;
  try {
    response = await fetch(`${apiBaseUrl()}/pest/diagnose`, {
      method: 'POST',
      headers: {
        Accept: 'application/json',
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ image_base64, mime }),
    });
  } catch {
    throw new Error('Could not reach the server. Start the backend and YS stack, then try again.');
  }

  const body = (await response.json().catch(() => ({}))) as PestDiagnoseResponse & {
    error?: string;
  };
  if (!response.ok) {
    throw new Error(body.error || 'Could not diagnose this crop photo.');
  }
  if (!body.report) {
    throw new Error('Diagnosis returned an empty report.');
  }
  return body;
}
