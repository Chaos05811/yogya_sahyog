import Constants from 'expo-constants';

import {
  getCurrentUser,
  getCurrentUserUuid,
  saveCurrentUserLocation,
  saveCurrentUserPlace,
  saveCurrentUserUuid,
  updateCurrentUser,
  type StoredUser,
} from './userStore';
import type { Coord, SavedLandSelection } from '../types';

export type FarmerProfile = {
  uuid: string;
  name: string;
  phone_no: string;
  village?: string;
  city?: string;
  district?: string;
  state?: string;
  caste?: string;
  latitude?: number;
  longitude?: number;
  coordinate?: { latitude: number; longitude: number };
  area?: number;
};

export type FieldWeather = {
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
  rain_mm?: number;
  city?: string;
  district?: string;
  state?: string;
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

export async function getFarmerProfile(): Promise<FarmerProfile | null> {
  const uuid = await getCurrentUserUuid();
  if (!uuid) {
    return null;
  }

  try {
    return await request<FarmerProfile>(`/users/${encodeURIComponent(uuid)}`, {
      method: 'GET',
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : '';
    if (message.includes('not found')) {
      return null;
    }
    return null;
  }
}

export async function updateFarmerProfile(input: {
  name: string;
  phone_no: string;
  village: string;
  caste?: string;
}): Promise<FarmerProfile> {
  const uuid = await getCurrentUserUuid();
  if (!uuid) {
    throw new Error('NO_USER');
  }

  const profile = await request<FarmerProfile>(`/users/${encodeURIComponent(uuid)}`, {
    method: 'PATCH',
    body: JSON.stringify({
      name: input.name.trim(),
      phone_no: input.phone_no,
      village: input.village.trim(),
      caste: input.caste ?? '',
    }),
  });

  await updateCurrentUser({
    name: profile.name,
    mobile: profile.phone_no,
    placeName: profile.village ?? input.village,
  });
  return profile;
}

export function farmCoordinateFromProfile(
  profile: FarmerProfile | null | undefined,
): Coord | null {
  const lat = Number(profile?.latitude ?? profile?.coordinate?.latitude);
  const lon = Number(profile?.longitude ?? profile?.coordinate?.longitude);
  if (!Number.isFinite(lat) || !Number.isFinite(lon)) {
    return null;
  }
  return { latitude: lat, longitude: lon };
}

export function farmPlaceLabel(profile: FarmerProfile | null | undefined): string {
  const parts = [profile?.city, profile?.district, profile?.state].filter(
    (part, index, list) => Boolean(part) && list.indexOf(part) === index,
  );
  return parts.join(', ');
}

export async function fetchFieldWeather(): Promise<FieldWeather> {
  const uuid = await getCurrentUserUuid();
  if (!uuid) {
    throw new Error('Save your farm location first.');
  }
  const query = new URLSearchParams({ uuid });
  return request<FieldWeather>(`/weather?${query.toString()}`, { method: 'GET' });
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
  await applyFarmerProfileLocally(profile);
  return profile;
}

/** Mirror backend farm fields into local session used for post-login routing. */
export async function applyFarmerProfileLocally(
  profile: FarmerProfile,
): Promise<StoredUser | null> {
  await saveCurrentUserUuid(profile.uuid);
  await saveCurrentUserPlace({
    city: profile.city,
    district: profile.district,
    state: profile.state,
  });

  const coord = farmCoordinateFromProfile(profile);
  if (coord) {
    const current = await getCurrentUser();
    const existing = current?.location;
    const placeComplete = Boolean(
      profile.city?.trim() && profile.district?.trim() && profile.state?.trim(),
    );
    await saveCurrentUserLocation(
      {
        savedAt: existing?.savedAt || new Date().toISOString(),
        deviceLocation: coord,
        lands: existing?.lands ?? null,
        totalAreaAcres: existing?.totalAreaAcres ?? (typeof profile.area === 'number' ? profile.area : null),
        totalAreaHectares: existing?.totalAreaHectares ?? null,
        hasLandArea: existing?.hasLandArea ?? false,
      },
      { completed: placeComplete },
    );
  }

  return getCurrentUser();
}

export async function refreshLocalFarmerProfile(): Promise<StoredUser | null> {
  const profile = await getFarmerProfile();
  if (!profile) {
    return getCurrentUser();
  }
  return applyFarmerProfileLocally(profile);
}

export async function updateFarmerLocation(
  uuid: string,
  input: {
    coordinate: Coord;
    area: number;
  },
): Promise<FarmerProfile> {
  const profile = await request<FarmerProfile>(`/users/${encodeURIComponent(uuid)}/location`, {
    method: 'PATCH',
    body: JSON.stringify({
      coordinate: {
        latitude: input.coordinate.latitude,
        longitude: input.coordinate.longitude,
      },
      area: input.area,
    }),
  });
  await saveCurrentUserPlace({
    city: profile.city,
    district: profile.district,
    state: profile.state,
  });
  return profile;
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

  const coordinate = payload.lands?.[payload.lands.length - 1]?.center ?? payload.deviceLocation;
  if (!coordinate) {
    throw new Error('Could not read your location.');
  }

  await updateFarmerLocation(uuid, {
    coordinate,
    area: payload.totalAreaAcres ?? 0,
  });
}
