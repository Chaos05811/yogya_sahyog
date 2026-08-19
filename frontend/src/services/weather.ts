import { fetchFieldWeather } from './farmerProfile';
import type { Coord, WeatherSnapshot } from '../types';

function round(value: number | null | undefined): number {
  const n = Number(value);
  return Number.isFinite(n) ? Math.round(n) : 0;
}

function placeName(city?: string | null, district?: string | null, state?: string | null): string {
  const parts = [city, district, state].filter((part, index, list) => {
    return Boolean(part) && list.indexOf(part) === index;
  });
  return parts.join(', ') || 'Your farm';
}

export async function fetchWeather(coord: Coord | null): Promise<WeatherSnapshot | null> {
  if (!coord) {
    return null;
  }

  try {
    const data = await fetchFieldWeather(coord);
    return {
      locationName: placeName(data.city, data.district, data.state),
      temperatureC: round(data.c_temp),
      humidityPercent: round(data.c_humidity),
      rainfallProbability: round(data.c_rain),
      forecast: [
        {
          dayKey: 'today',
          highC: round(data.today_temp_high),
          lowC: round(data.today_temp_low),
          rainChance: round(data.today_rain),
        },
        {
          dayKey: 'tomorrow',
          highC: round(data.d2_temp_high),
          lowC: round(data.d2_temp_low),
          rainChance: round(data.d2_rain),
        },
        {
          dayKey: 'day3',
          highC: round(data.d3_temp_high),
          lowC: round(data.d3_temp_low),
          rainChance: round(data.d3_rain),
        },
      ],
      source: 'open-meteo',
    };
  } catch {
    return null;
  }
}
