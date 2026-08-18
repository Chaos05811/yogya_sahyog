import type { Coord } from '../types';

const EARTH_RADIUS_M = 6378137;
const SQ_METERS_PER_ACRE = 4046.8564224;
const SQ_METERS_PER_HECTARE = 10000;

export function polygonAreaSqMeters(coords: Coord[]): number {
  if (coords.length < 3) {
    return 0;
  }

  let sum = 0;
  for (let index = 0; index < coords.length; index += 1) {
    const next = (index + 1) % coords.length;
    const lat1 = (coords[index].latitude * Math.PI) / 180;
    const lat2 = (coords[next].latitude * Math.PI) / 180;
    const lon1 = (coords[index].longitude * Math.PI) / 180;
    const lon2 = (coords[next].longitude * Math.PI) / 180;
    sum += (lon2 - lon1) * (2 + Math.sin(lat1) + Math.sin(lat2));
  }

  return Math.abs((sum * EARTH_RADIUS_M * EARTH_RADIUS_M) / 2);
}

export function toAcres(sqMeters: number): number {
  return sqMeters / SQ_METERS_PER_ACRE;
}

export function toHectares(sqMeters: number): number {
  return sqMeters / SQ_METERS_PER_HECTARE;
}

export function polygonCenter(coords: Coord[]): Coord {
  const latitude = coords.reduce((sum, point) => sum + point.latitude, 0) / coords.length;
  const longitude = coords.reduce((sum, point) => sum + point.longitude, 0) / coords.length;
  return { latitude, longitude };
}

export function formatAcres(acres: number): string {
  return `${acres.toFixed(2)} acres`;
}

export function metersBetween(a: Coord, b: Coord): number {
  const earthRadius = 6371000;
  const dLat = ((b.latitude - a.latitude) * Math.PI) / 180;
  const dLon = ((b.longitude - a.longitude) * Math.PI) / 180;
  const lat1 = (a.latitude * Math.PI) / 180;
  const lat2 = (b.latitude * Math.PI) / 180;
  const haversine =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLon / 2) * Math.sin(dLon / 2);
  return 2 * earthRadius * Math.asin(Math.sqrt(haversine));
}
