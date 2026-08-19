import { useFocusEffect } from '@react-navigation/native';
import { useCallback, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { GOOGLE_MAPS_API_KEY } from '../constants/app';
import { getWeatherCopy } from '../i18n/weather';
import { coordFromLandSelection, fieldCenterFromSelection, getSavedLandSelection } from '../services/savedLocation';
import { fetchWeather } from '../services/weather';
import { spacing } from '../theme/spacing';
import { fonts } from '../theme/typography';
import type { ThemeColors } from '../theme/colors';
import { useThemedStyles } from '../theme/ThemeProvider';
import type { Coord, WeatherDayKey, WeatherSnapshot } from '../types';

type WeatherCardProps = {
  weather?: WeatherSnapshot | null;
  languageId: string;
};

function dayLabel(key: WeatherDayKey, languageId: string): string {
  const copy = getWeatherCopy(languageId);
  if (key === 'today') {
    return copy.today;
  }
  if (key === 'tomorrow') {
    return copy.tomorrow;
  }
  return copy.day3;
}

function round(value: unknown): number {
  const n = Number(value);
  return Number.isFinite(n) ? Math.round(n) : 0;
}

function placeLabel(city?: string | null, district?: string | null, state?: string | null): string {
  return [city, district, state].filter((part, index, list) => Boolean(part) && list.indexOf(part) === index).join(', ');
}

async function reverseGeocodeGoogle(coord: Coord): Promise<{ city: string; district: string; state: string }> {
  const url =
    `https://maps.googleapis.com/maps/api/geocode/json?latlng=${coord.latitude},${coord.longitude}` +
    `&key=${GOOGLE_MAPS_API_KEY}`;
  const response = await fetch(url);
  if (!response.ok) {
    return { city: '', district: '', state: '' };
  }
  const data = await response.json();
  const components = data?.results?.[0]?.address_components ?? [];
  const find = (type: string) =>
    components.find((item: { long_name?: string; types?: string[] }) => item.types?.includes(type))
      ?.long_name ?? '';
  return {
    city: find('locality') || find('postal_town') || find('sublocality') || find('administrative_area_level_3'),
    district: find('administrative_area_level_2') || find('administrative_area_level_3'),
    state: find('administrative_area_level_1'),
  };
}

async function loadFieldWeather(): Promise<WeatherSnapshot | null> {
  const saved = await getSavedLandSelection();
  const coord = fieldCenterFromSelection(saved) ?? coordFromLandSelection(saved);
  if (!coord) {
    return null;
  }

  const [weather, googlePlace] = await Promise.all([
    fetchWeather(coord).then((next) => next ?? fetchOpenMeteoJson(coord)),
    reverseGeocodeGoogle(coord),
  ]);
  if (!weather) {
    return null;
  }

  return {
    ...weather,
    locationName:
      placeLabel(googlePlace.city, googlePlace.district, googlePlace.state) || weather.locationName,
  };
}

async function fetchOpenMeteoJson(coord: Coord): Promise<WeatherSnapshot | null> {
  const params = new URLSearchParams({
    latitude: String(coord.latitude),
    longitude: String(coord.longitude),
    hourly:
      'temperature_2m,relative_humidity_2m,precipitation,weather_code,wind_speed_10m,precipitation_probability',
    forecast_days: '3',
    timezone: 'auto',
    format: 'json',
  });
  const url = `https://api.open-meteo.com/v1/forecast?${params.toString()}`;

  const response = await fetch(url, {
    method: 'GET',
    headers: {
      Accept: 'application/json',
      'Cache-Control': 'no-cache',
    },
  });
  if (!response.ok) {
    return null;
  }

  const data = await response.json();
  const hourly = data.hourly ?? {};
  const temp = hourly.temperature_2m ?? [];
  const humidity = hourly.relative_humidity_2m ?? [];
  const rainChance = hourly.precipitation_probability ?? [];
  const dayTemps = (start: number, end: number) => {
    const slice = temp.slice(start, end).map((value: unknown) => Number(value)).filter((value: number) => Number.isFinite(value));
    if (slice.length === 0) {
      return { min: 0, max: 0 };
    }
    return { min: Math.min(...slice), max: Math.max(...slice) };
  };
  const dayRain = (start: number, end: number) => {
    const slice = rainChance.slice(start, end).map((value: unknown) => Number(value)).filter((value: number) => Number.isFinite(value));
    return slice.length ? Math.max(...slice) : 0;
  };
  const today = dayTemps(0, 24);
  const day2 = dayTemps(24, 48);
  const day3 = dayTemps(48, 72);

  return {
    locationName: 'Your farm',
    temperatureC: round(temp[0]),
    humidityPercent: round(humidity[0]),
    rainfallProbability: round(rainChance[0]),
    forecast: [
      {
        dayKey: 'today',
        highC: round(today.max),
        lowC: round(today.min),
        rainChance: round(dayRain(0, 24)),
      },
      {
        dayKey: 'tomorrow',
        highC: round(day2.max),
        lowC: round(day2.min),
        rainChance: round(dayRain(24, 48)),
      },
      {
        dayKey: 'day3',
        highC: round(day3.max),
        lowC: round(day3.min),
        rainChance: round(dayRain(48, 72)),
      },
    ],
    source: 'open-meteo',
  };
}

export function WeatherCard({ languageId }: WeatherCardProps) {
  const styles = useThemedStyles(makeStyles);
  const copy = getWeatherCopy(languageId);
  const [live, setLive] = useState<WeatherSnapshot | null>(null);

  useFocusEffect(
    useCallback(() => {
      let active = true;
      loadFieldWeather()
        .then((next) => {
          if (active && next) {
            setLive(next);
          }
        })
        .catch(() => undefined);
      return () => {
        active = false;
      };
    }, []),
  );

  const shown = live;
  const place = shown?.locationName && shown.locationName !== 'Your farm' ? shown.locationName : copy.yourFarm;

  return (
    <View style={styles.card}>
      <Text style={styles.kicker}>{copy.weather}</Text>
      <Text style={styles.place}>{place}</Text>
      <Text style={styles.temp}>{shown ? `${shown.temperatureC}°C` : '—'}</Text>

      <View style={styles.statsRow}>
        <View style={styles.stat}>
          <Text style={styles.statLabel}>{copy.humidity}</Text>
          <Text style={styles.statValue}>{shown ? `${shown.humidityPercent}%` : '—'}</Text>
        </View>
        <View style={styles.stat}>
          <Text style={styles.statLabel}>{copy.rainChance}</Text>
          <Text style={styles.statValue}>{shown ? `${shown.rainfallProbability}%` : '—'}</Text>
        </View>
      </View>

      <Text style={styles.forecastTitle}>{copy.nextDays}</Text>
      <View style={styles.forecastRow}>
        {(shown?.forecast ?? []).map((day) => (
          <View key={day.dayKey} style={styles.forecastDay}>
            <Text style={styles.forecastLabel}>{dayLabel(day.dayKey, languageId)}</Text>
            <Text style={styles.forecastTemp}>
              {day.highC}° / {day.lowC}°
            </Text>
            <Text style={styles.forecastRain}>
              {day.rainChance}% {copy.rain}
            </Text>
          </View>
        ))}
      </View>
    </View>
  );
}

const makeStyles = (colors: ThemeColors) =>
  StyleSheet.create({
    card: {
      backgroundColor: colors.surface,
      borderColor: colors.border,
      borderWidth: 1,
      borderRadius: 16,
      paddingVertical: spacing.compact,
      paddingHorizontal: spacing.md,
      minHeight: 220,
      shadowColor: '#102318',
      shadowOffset: { width: 0, height: 3 },
      shadowOpacity: 0.05,
      shadowRadius: 8,
      elevation: 2,
    },
    kicker: {
      color: colors.secondary,
      fontFamily: fonts.semibold,
      fontSize: 12,
      marginBottom: 2,
    },
    place: {
      color: colors.text,
      fontFamily: fonts.semibold,
      fontSize: 14,
      marginBottom: spacing.xs,
    },
    temp: {
      color: colors.primary,
      fontFamily: fonts.temp,
      fontSize: 42,
      letterSpacing: 0.5,
      marginBottom: spacing.sm,
    },
    statsRow: {
      flexDirection: 'row',
      gap: spacing.sm,
      marginBottom: spacing.compact,
    },
    stat: {
      flex: 1,
      backgroundColor: colors.paleSage,
      borderRadius: 10,
      paddingVertical: spacing.sm,
      paddingHorizontal: spacing.compact,
    },
    statLabel: {
      color: colors.textMuted,
      fontFamily: fonts.body,
      fontSize: 11,
      marginBottom: 2,
    },
    statValue: {
      color: colors.text,
      fontFamily: fonts.bold,
      fontSize: 16,
    },
    forecastTitle: {
      color: colors.text,
      fontFamily: fonts.semibold,
      fontSize: 13,
      marginBottom: spacing.sm,
    },
    forecastRow: {
      flexDirection: 'row',
      gap: spacing.xs,
    },
    forecastDay: {
      flex: 1,
      backgroundColor: colors.lightGreen,
      borderRadius: 10,
      paddingVertical: spacing.sm,
      paddingHorizontal: 4,
      alignItems: 'center',
    },
    forecastLabel: {
      color: colors.textMuted,
      fontFamily: fonts.medium,
      fontSize: 11,
      marginBottom: 2,
    },
    forecastTemp: {
      color: colors.text,
      fontFamily: fonts.semibold,
      fontSize: 12,
      marginBottom: 1,
    },
    forecastRain: {
      color: colors.secondary,
      fontFamily: fonts.body,
      fontSize: 11,
    },
  });
