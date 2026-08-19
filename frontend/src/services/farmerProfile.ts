import Constants from 'expo-constants';

import {
  getCurrentUser,
  getCurrentUserUuid,
  saveCurrentUserPlace,
  saveCurrentUserUuid,
  updateCurrentUser,
} from './userStore';
import { coordFromLandSelection } from './savedLocation';
import type { Coord, SavedLandSelection } from '../types';

export type FarmerProfile = {
  uuid: string;
  name: string;
  phone_no: string;
  village?: string;
  city?: string;
  district?: string;
  state?: string;
  area?: number;
  latitude?: number;
  longitude?: number;
  coordinate?: { latitude: number; longitude: number };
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
): Promise<{ city?: string; district?: string; state?: string }> {
  return request(`/users/${encodeURIComponent(uuid)}/location`, {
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

  const coordinate = coordFromLandSelection(payload);
  if (!coordinate) {
    throw new Error('Could not read your location.');
  }

  const saved = await updateFarmerLocation(uuid, {
    coordinate,
    area: payload.totalAreaAcres ?? 0,
  });
  await saveCurrentUserPlace({
    city: saved.city,
    district: saved.district,
    state: saved.state,
  });
}

export async function getFarmerProfile(): Promise<FarmerProfile | null> {
  const uuid = await getCurrentUserUuid();
  if (!uuid) {
    return null;
  }
  try {
    const profile = await request<FarmerProfile>(`/users/${encodeURIComponent(uuid)}`, {
      method: 'GET',
    });
    try {
      const geocodedPlace = [profile.city, profile.district, profile.state]
        .filter((part, index, list) => Boolean(part) && list.indexOf(part) === index)
        .join(', ');
      await updateCurrentUser({
        name: profile.name,
        mobile: profile.phone_no,
        placeName: geocodedPlace || profile.village || undefined,
      });
    } catch {
      // Keep DynamoDB as source of truth even if local file is missing.
    }
    return profile;
  } catch {
    return null;
  }
}

export async function updateFarmerProfile(input: {
  name: string;
  phone_no: string;
  village: string;
}): Promise<FarmerProfile> {
  const uuid = await getCurrentUserUuid();
  if (!uuid) {
    throw new Error('NO_USER');
  }
  const updated = await request<FarmerProfile>(`/users/${encodeURIComponent(uuid)}`, {
    method: 'PATCH',
    body: JSON.stringify({
      name: input.name,
      phone_no: input.phone_no,
      village: input.village,
    }),
  });
  await updateCurrentUser({
    name: updated.name,
    mobile: updated.phone_no,
    placeName: updated.village ?? input.village,
  });
  return updated;
}

export type FieldWeatherResponse = {
  c_temp: number;
  c_humidity: number;
  c_rain: number;
  today_temp_low: number;
  today_temp_high: number;
  today_rain: number;
  d2_temp_low: number;
  d2_temp_high: number;
  d2_rain: number;
  d3_temp_low: number;
  d3_temp_high: number;
  d3_rain: number;
  city?: string | null;
  district?: string | null;
  state?: string | null;
};

export async function fetchFieldWeather(coord: Coord): Promise<FieldWeatherResponse> {
  const uuid = await getCurrentUserUuid();
  const params = new URLSearchParams({
    latitude: String(coord.latitude),
    longitude: String(coord.longitude),
  });
  if (uuid) {
    params.set('uuid', uuid);
  }
  return request<FieldWeatherResponse>(`/weather?${params.toString()}`, { method: 'GET' });
}
