import * as Location from 'expo-location';

import type { Coord, WeatherSnapshot } from '../types';

function dummyFromCoord(coord: Coord) {
  const seed = Math.abs(Math.round(coord.latitude * 47 + coord.longitude * 13));
  const temperatureC = 24 + (seed % 11);
  const humidityPercent = 42 + (seed % 38);
  const rainfallProbability = 8 + (seed % 62);

  return {
    temperatureC,
    humidityPercent,
    rainfallProbability,
    forecast: [
      {
        dayKey: 'today' as const,
        highC: temperatureC + 2,
        lowC: temperatureC - 5,
        rainChance: rainfallProbability,
      },
      {
        dayKey: 'tomorrow' as const,
        highC: temperatureC + 1,
        lowC: temperatureC - 4,
        rainChance: Math.min(90, rainfallProbability + 7),
      },
      {
        dayKey: 'day3' as const,
        highC: temperatureC - 1,
        lowC: temperatureC - 6,
        rainChance: Math.max(5, rainfallProbability - 12),
      },
    ],
  };
}

async function localPlaceName(coord: Coord): Promise<string> {
  try {
    const places = await Location.reverseGeocodeAsync(coord);
    const place = places[0];
    if (!place) {
      return 'Your farm';
    }

    const parts = [
      place.district,
      place.street,
      place.subregion,
      place.city,
      place.name,
      place.region,
    ].filter((part, index, list) => Boolean(part) && list.indexOf(part) === index);

    return parts.slice(0, 3).join(', ') || 'Your farm';
  } catch {
    return 'Your farm';
  }
}

/**
 * Home screen weather loader.
 * Replace the dummyFromCoord() call with a real API later — keep returning WeatherSnapshot.
 */
export async function fetchWeather(coord: Coord | null): Promise<WeatherSnapshot> {
  const fallback: Coord = { latitude: 23.0225, longitude: 72.5714 };
  const location = coord ?? fallback;
  const dummy = dummyFromCoord(location);
  const locationName = await localPlaceName(location);

  return {
    locationName,
    source: 'dummy',
    ...dummy,
  };
}
