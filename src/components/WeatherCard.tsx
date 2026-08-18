import { StyleSheet, Text, View } from 'react-native';

import { getWeatherCopy } from '../i18n/weather';
import { spacing } from '../theme/spacing';
import { fonts } from '../theme/typography';
import type { ThemeColors } from '../theme/colors';
import { useThemedStyles } from '../theme/ThemeProvider';
import type { WeatherDayKey, WeatherSnapshot } from '../types';

type WeatherCardProps = {
  weather: WeatherSnapshot;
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

export function WeatherCard({ weather, languageId }: WeatherCardProps) {
  const styles = useThemedStyles(makeStyles);
  const copy = getWeatherCopy(languageId);
  const place = weather.locationName === 'Your farm' ? copy.yourFarm : weather.locationName;

  return (
    <View style={styles.card}>
      <Text style={styles.kicker}>{copy.weather}</Text>
      <Text style={styles.place}>{place}</Text>
      <Text style={styles.temp}>{weather.temperatureC}°C</Text>

      <View style={styles.statsRow}>
        <View style={styles.stat}>
          <Text style={styles.statLabel}>{copy.humidity}</Text>
          <Text style={styles.statValue}>{weather.humidityPercent}%</Text>
        </View>
        <View style={styles.stat}>
          <Text style={styles.statLabel}>{copy.rainChance}</Text>
          <Text style={styles.statValue}>{weather.rainfallProbability}%</Text>
        </View>
      </View>

      <Text style={styles.forecastTitle}>{copy.nextDays}</Text>
      <View style={styles.forecastRow}>
        {weather.forecast.map((day) => (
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
