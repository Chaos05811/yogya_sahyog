import Constants from 'expo-constants';

import type { FertilizerRecommendation } from '../types/fertilizer';
import { createFarmerProfile } from './farmerProfile';
import { getCurrentUser, getCurrentUserUuid } from './userStore';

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

export type FertilizerRecommendRequest = {
  cropId: string;
  cropName: string;
  plantCount: number;
  /** saved = auth farm; session = one-time map (does not update yogya) */
  locationSource: 'saved' | 'session';
  latitude?: number;
  longitude?: number;
  acres?: number;
};

export type FertilizerRecommendResponse = {
  recommendation: FertilizerRecommendation;
  placeLabel?: string;
  locationSource: 'saved' | 'session';
  acres: number;
};

async function resolveUuid(): Promise<string> {
  const existing = await getCurrentUserUuid();
  if (existing) {
    return existing;
  }
  const local = await getCurrentUser();
  if (!local?.mobile) {
    throw new Error('Save your farm location first.');
  }
  const created = await createFarmerProfile({
    name: local.name,
    phone_no: local.mobile,
  });
  return created.uuid;
}

function apiErrorMessage(body: { error?: string; detail?: unknown }, status: number): string {
  if (typeof body.error === 'string' && body.error.trim()) {
    return body.error;
  }
  if (typeof body.detail === 'string' && body.detail.trim()) {
    return body.detail;
  }
  return `Could not get fertilizer advice (${status}).`;
}

export async function fetchFertilizerRecommendation(
  input: FertilizerRecommendRequest,
): Promise<FertilizerRecommendResponse> {
  const uuid = await resolveUuid();

  let response: Response;
  try {
    response = await fetch(`${apiBaseUrl()}/fertilizer/recommend`, {
      method: 'POST',
      headers: {
        Accept: 'application/json',
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        uuid,
        cropId: input.cropId,
        cropName: input.cropName,
        plantCount: input.plantCount,
        locationSource: input.locationSource,
        latitude: input.latitude,
        longitude: input.longitude,
        acres: input.acres,
      }),
    });
  } catch {
    throw new Error(
      'Could not reach the server. Start the backend and prediction model, then try again.',
    );
  }

  const body = (await response.json().catch(() => ({}))) as FertilizerRecommendResponse & {
    error?: string;
    detail?: unknown;
  };
  if (!response.ok) {
    throw new Error(apiErrorMessage(body, response.status));
  }
  if (!body.recommendation?.fertilizer || !Array.isArray(body.recommendation.nutrients)) {
    throw new Error('Fertilizer model returned an incomplete recommendation.');
  }
  return body;
}
