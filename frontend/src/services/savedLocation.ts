import AsyncStorage from '@react-native-async-storage/async-storage';

import { LAND_STORAGE_KEY } from '../constants/app';
import type { Coord, SavedLandSelection } from '../types';
import { getCurrentUser } from './userStore';

export async function getSavedLandSelection(): Promise<SavedLandSelection | null> {
  const user = await getCurrentUser();
  if (user?.location) {
    return user.location;
  }

  const raw = await AsyncStorage.getItem(LAND_STORAGE_KEY);
  if (!raw) {
    return null;
  }
  return JSON.parse(raw) as SavedLandSelection;
}

export function coordFromLandSelection(saved: SavedLandSelection | null): Coord | null {
  if (!saved) {
    return null;
  }
  if (saved.lands && saved.lands.length > 0) {
    return saved.lands[saved.lands.length - 1].center;
  }
  return saved.deviceLocation ?? null;
}

/** Drawn field only. Never the phone's live GPS. Uses the latest drawn plot. */
export function fieldCenterFromSelection(saved: SavedLandSelection | null): Coord | null {
  if (saved?.lands && saved.lands.length > 0) {
    return saved.lands[saved.lands.length - 1].center;
  }
  return null;
}
