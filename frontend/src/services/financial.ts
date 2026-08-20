import Constants from 'expo-constants';

import type { CalculatedCropEstimate, LandUnit } from '../types/financial';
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

export type FinancialEstimateRequest = {
  cropId: string;
  cropName: string;
  area: number;
  unit: LandUnit;
  budget: number;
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
  return `Could not estimate cultivation cost (${status}).`;
}

export async function fetchFinancialEstimate(
  input: FinancialEstimateRequest,
): Promise<CalculatedCropEstimate> {
  const uuid = await resolveUuid();

  let response: Response;
  try {
    response = await fetch(`${apiBaseUrl()}/financial/estimate`, {
      method: 'POST',
      headers: {
        Accept: 'application/json',
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        uuid,
        cropId: input.cropId,
        cropName: input.cropName,
        area: input.area,
        unit: input.unit,
        budget: input.budget,
      }),
    });
  } catch {
    throw new Error(
      'Could not reach the server. Start the backend and prediction model, then try again.',
    );
  }

  const body = (await response.json().catch(() => ({}))) as CalculatedCropEstimate & {
    error?: string;
    detail?: unknown;
  };
  if (!response.ok) {
    throw new Error(apiErrorMessage(body, response.status));
  }
  if (typeof body.total !== 'number' || !body.breakdown) {
    throw new Error('Budget model returned an incomplete estimate.');
  }
  return body;
}
