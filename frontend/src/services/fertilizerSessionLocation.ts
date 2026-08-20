import type { Coord, SavedLandSelection } from '../types';

/**
 * One-time land selection for Fertilizer Advice only.
 * Never written to the farmer profile / yogya location.
 */
let session: SavedLandSelection | null = null;

export function setFertilizerSessionLocation(payload: SavedLandSelection): void {
  session = payload;
}

export function getFertilizerSessionLocation(): SavedLandSelection | null {
  return session;
}

export function clearFertilizerSessionLocation(): void {
  session = null;
}

export function fertilizerSessionCenter(
  payload: SavedLandSelection | null = session,
): Coord | null {
  if (!payload) {
    return null;
  }
  const fromLand = payload.lands?.[payload.lands.length - 1]?.center;
  if (fromLand) {
    return fromLand;
  }
  return payload.deviceLocation;
}

export function fertilizerSessionAcres(
  payload: SavedLandSelection | null = session,
): number | null {
  const acres = Number(payload?.totalAreaAcres);
  if (Number.isFinite(acres) && acres > 0) {
    return acres;
  }
  return null;
}

export function fertilizerSessionLabel(payload: SavedLandSelection): string {
  const acres = fertilizerSessionAcres(payload);
  if (acres != null) {
    return `Mapped field · ${acres.toFixed(2)} acres (this advice only)`;
  }
  return 'Mapped field (this advice only)';
}
