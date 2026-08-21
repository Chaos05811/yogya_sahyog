import AsyncStorage from '@react-native-async-storage/async-storage';
import * as FileSystem from 'expo-file-system/legacy';

import { LAND_STORAGE_KEY } from '../constants/app';
import type { SavedLandSelection } from '../types';

export type StoredUser = {
  name: string;
  mobile: string;
  password: string;
  languageId: string;
  createdAt: string;
  hasCompletedLocation: boolean;
  location: SavedLandSelection | null;
  placeName?: string;
  city?: string;
  district?: string;
  state?: string;
  uuid?: string;
};

export type AppDataFile = {
  languageId: string;
  currentUserMobile: string | null;
  users: StoredUser[];
};

const FILE_NAME = 'yogya-sahyog-user-data.json';

type LanguageListener = (languageId: string) => void;
const languageListeners = new Set<LanguageListener>();

/** Subscribe to language changes from Profile / Change language. */
export function subscribeLanguageChange(listener: LanguageListener): () => void {
  languageListeners.add(listener);
  return () => {
    languageListeners.delete(listener);
  };
}

function notifyLanguageChange(languageId: string): void {
  const id = languageId || 'en';
  languageListeners.forEach((listener) => {
    try {
      listener(id);
    } catch {
      // ignore subscriber errors
    }
  });
}

function filePath(): string {
  return `${FileSystem.documentDirectory ?? ''}${FILE_NAME}`;
}

function emptyData(): AppDataFile {
  return {
    languageId: 'en',
    currentUserMobile: null,
    users: [],
  };
}

export async function readAppData(): Promise<AppDataFile> {
  try {
    const path = filePath();
    const info = await FileSystem.getInfoAsync(path);
    if (!info.exists) {
      return emptyData();
    }
    const raw = await FileSystem.readAsStringAsync(path);
    return JSON.parse(raw) as AppDataFile;
  } catch {
    return emptyData();
  }
}

export async function writeAppData(data: AppDataFile): Promise<void> {
  const path = filePath();
  await FileSystem.writeAsStringAsync(path, JSON.stringify(data, null, 2));
}

export async function saveLanguageId(languageId: string): Promise<void> {
  const data = await readAppData();
  data.languageId = languageId;
  if (data.currentUserMobile) {
    data.users = data.users.map((user) =>
      user.mobile === data.currentUserMobile ? { ...user, languageId } : user,
    );
  }
  await writeAppData(data);
  notifyLanguageChange(languageId);
}

export async function getLanguageId(): Promise<string> {
  const data = await readAppData();
  const top = String(data.languageId || '').trim().toLowerCase().slice(0, 2);
  let fromUser = '';
  if (data.currentUserMobile) {
    const user = data.users.find((entry) => entry.mobile === data.currentUserMobile);
    fromUser = String(user?.languageId || '')
      .trim()
      .toLowerCase()
      .slice(0, 2);
  }

  // Prefer an Indic language from either app-level or the logged-in user profile.
  const resolved =
    (top && top !== 'en' ? top : '') ||
    (fromUser && fromUser !== 'en' ? fromUser : '') ||
    top ||
    fromUser ||
    'en';

  // Heal mismatched top-level language after Profile / login.
  if (resolved !== 'en' && data.languageId !== resolved) {
    data.languageId = resolved;
    await writeAppData(data);
  }

  return resolved;
}

export async function registerUser(input: {
  name: string;
  mobile: string;
  password: string;
  languageId: string;
}): Promise<StoredUser> {
  const data = await readAppData();
  const existing = data.users.find((user) => user.mobile === input.mobile);
  if (existing) {
    throw new Error('This mobile number already has an account. Please login.');
  }

  const user: StoredUser = {
    name: input.name.trim(),
    mobile: input.mobile,
    password: input.password,
    languageId: input.languageId,
    createdAt: new Date().toISOString(),
    hasCompletedLocation: false,
    location: null,
  };

  data.languageId = input.languageId;
  data.currentUserMobile = user.mobile;
  data.users.push(user);
  await writeAppData(data);
  notifyLanguageChange(input.languageId);
  return user;
}

export async function loginUser(mobile: string, password: string): Promise<StoredUser> {
  const data = await readAppData();
  const user = data.users.find((entry) => entry.mobile === mobile);
  if (!user) {
    throw new Error('No account found. Please create an account.');
  }
  if (user.password !== password) {
    throw new Error('Mobile number or password is incorrect.');
  }

  data.currentUserMobile = user.mobile;
  data.languageId = user.languageId || data.languageId || 'en';
  await writeAppData(data);
  notifyLanguageChange(data.languageId);
  return user;
}

export async function logoutCurrentUser(): Promise<void> {
  const data = await readAppData();
  data.currentUserMobile = null;
  await writeAppData(data);
  await AsyncStorage.removeItem(LAND_STORAGE_KEY);
}

export async function getCurrentUser(): Promise<StoredUser | null> {
  const data = await readAppData();
  if (!data.currentUserMobile) {
    return null;
  }
  return data.users.find((user) => user.mobile === data.currentUserMobile) ?? null;
}

export async function getCurrentUserUuid(): Promise<string | null> {
  const user = await getCurrentUser();
  return user?.uuid ?? null;
}

export async function saveCurrentUserUuid(uuid: string): Promise<void> {
  const data = await readAppData();
  const mobile = data.currentUserMobile;
  if (!mobile) {
    return;
  }

  data.users = data.users.map((user) =>
    user.mobile === mobile ? { ...user, uuid } : user,
  );
  await writeAppData(data);
}

export async function saveCurrentUserLocation(
  location: SavedLandSelection,
  options?: { completed?: boolean },
): Promise<void> {
  const completed = options?.completed ?? false;
  const withArea = {
    ...location,
    hasLandArea: Boolean(location.lands && location.lands.length > 0),
  };

  const data = await readAppData();
  const mobile = data.currentUserMobile;
  if (!mobile) {
    await AsyncStorage.setItem(LAND_STORAGE_KEY, JSON.stringify(withArea));
    return;
  }

  data.users = data.users.map((user) => {
    if (user.mobile !== mobile) {
      return user;
    }
    return {
      ...user,
      hasCompletedLocation: completed || user.hasCompletedLocation,
      location: withArea,
    };
  });
  await writeAppData(data);
  await AsyncStorage.setItem(LAND_STORAGE_KEY, JSON.stringify(withArea));
}

export async function saveCurrentUserPlace(place: {
  city?: string | null;
  district?: string | null;
  state?: string | null;
}): Promise<void> {
  const city = place.city?.trim() || '';
  const district = place.district?.trim() || '';
  const state = place.state?.trim() || '';
  const placeName = [city, district, state].filter(Boolean).join(', ');

  const data = await readAppData();
  const mobile = data.currentUserMobile;
  if (!mobile) {
    return;
  }

  data.users = data.users.map((user) =>
    user.mobile === mobile
      ? {
          ...user,
          city,
          district,
          state,
          placeName,
        }
      : user,
  );
  await writeAppData(data);
}

export function locationHasLandArea(location: SavedLandSelection | null): boolean {
  return Boolean(location?.lands && location.lands.length > 0);
}

function hasValidCoordinate(location: SavedLandSelection | null | undefined): boolean {
  const lat = Number(location?.deviceLocation?.latitude);
  const lon = Number(location?.deviceLocation?.longitude);
  return Number.isFinite(lat) && Number.isFinite(lon);
}

/** True when farm GPS + city/district/state are all present (skip LocationSelect → go Home). */
export function hasFinishedLocationSetup(user: StoredUser | null): boolean {
  if (!user) {
    return false;
  }
  const city = (user.city || '').trim();
  const district = (user.district || '').trim();
  const state = (user.state || '').trim();
  return hasValidCoordinate(user.location) && Boolean(city && district && state);
}

export async function updateCurrentUser(patch: {
  name?: string;
  mobile?: string;
  placeName?: string;
}): Promise<StoredUser> {
  const data = await readAppData();
  const mobile = data.currentUserMobile;
  if (!mobile) {
    throw new Error('NO_USER');
  }

  const user = data.users.find((entry) => entry.mobile === mobile);
  if (!user) {
    throw new Error('NO_USER');
  }

  let nextMobile = user.mobile;
  if (patch.mobile && patch.mobile !== user.mobile) {
    const taken = data.users.some((entry) => entry.mobile === patch.mobile);
    if (taken) {
      throw new Error('PHONE_TAKEN');
    }
    nextMobile = patch.mobile;
    data.currentUserMobile = nextMobile;
  }

  const updated: StoredUser = {
    ...user,
    name: patch.name?.trim() ?? user.name,
    mobile: nextMobile,
    placeName: patch.placeName !== undefined ? patch.placeName.trim() : user.placeName,
  };

  data.users = data.users.map((entry) => (entry.mobile === mobile ? updated : entry));
  await writeAppData(data);
  return updated;
}
