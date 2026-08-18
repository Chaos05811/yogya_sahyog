import Constants from 'expo-constants';

import {
  getCurrentUser,
  getCurrentUserUuid,
  saveCurrentUserUuid,
} from './userStore';
import type { Coord, SavedLandSelection } from '../types';

export type FarmerProfile = {
  uuid: string;
  name: string;
  phone_no: string;
  coordinate?: { latitude: number; longitude: number };
  area?: number;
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

async function request<T>(path: string, init: RequestInit): Promise<T> {
  let response: Response;
  try {
    response = await fetch(`${apiBaseUrl()}${path}`, {
      ...init,
      headers: {
        Accept: 'application/json',
        'Content-Type': 'application/json',
        ...(init.headers ?? {}),
      },
    });
  } catch {
    throw new Error('Could not reach the server. Start the backend and try again.');
  }

  const body = (await response.json().catch(() => ({}))) as { error?: string } & T;
  if (!response.ok) {
    throw new Error(body.error || 'Could not save farmer profile.');
  }
  return body;
}

export async function createFarmerProfile(input: {
  name: string;
  phone_no: string;
}): Promise<FarmerProfile> {
  const profile = await request<FarmerProfile>('/users', {
    method: 'POST',
    body: JSON.stringify({
      name: input.name.trim(),
      phone_no: input.phone_no,
    }),
  });
  await saveCurrentUserUuid(profile.uuid);
  return profile;
}

export async function updateFarmerLocation(
  uuid: string,
  input: {
    coordinate: Coord;
    area: number;
  },
): Promise<void> {
  await request(`/users/${encodeURIComponent(uuid)}/location`, {
    method: 'PATCH',
    body: JSON.stringify({
      coordinate: {
        latitude: input.coordinate.latitude,
        longitude: input.coordinate.longitude,
      },
      area: input.area,
    }),
  });
}

export async function saveLandSelectionRemote(payload: SavedLandSelection): Promise<void> {
  const user = await getCurrentUser();
  let uuid = user?.uuid ?? (await getCurrentUserUuid());

  if (!uuid) {
    if (!user?.mobile) {
      throw new Error('Could not save land. Please sign in again.');
    }
    const created = await createFarmerProfile({
      name: user.name,
      phone_no: user.mobile,
    });
    uuid = created.uuid;
  }

  const coordinate = payload.deviceLocation ?? payload.lands?.[0]?.center;
  if (!coordinate) {
    throw new Error('Could not read your location.');
  }

  await updateFarmerLocation(uuid, {
    coordinate,
    area: payload.totalAreaAcres ?? 0,
  });
}
