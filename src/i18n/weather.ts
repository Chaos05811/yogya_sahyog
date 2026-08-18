export type WeatherCopy = {
  weather: string;
  humidity: string;
  rainChance: string;
  nextDays: string;
  rain: string;
  today: string;
  tomorrow: string;
  day3: string;
  yourFarm: string;
};

const WEATHER: Record<string, WeatherCopy> = {
  en: {
    weather: 'Weather',
    humidity: 'Humidity',
    rainChance: 'Rain chance',
    nextDays: 'Next 3 days',
    rain: 'rain',
    today: 'Today',
    tomorrow: 'Tomorrow',
    day3: 'Day 3',
    yourFarm: 'Your farm',
  },
  hi: {
    weather: 'मौसम',
    humidity: 'नमी',
    rainChance: 'बारिश की संभावना',
    nextDays: 'अगले 3 दिन',
    rain: 'बारिश',
    today: 'आज',
    tomorrow: 'कल',
    day3: 'तीसरा दिन',
    yourFarm: 'आपका खेत',
  },
  gu: {
    weather: 'હવામાન',
    humidity: 'ભેજ',
    rainChance: 'વરસાદની શક્યતા',
    nextDays: 'આગલા 3 દિવસ',
    rain: 'વરસાદ',
    today: 'આજે',
    tomorrow: 'કાલે',
    day3: 'ત્રીજો દિવસ',
    yourFarm: 'તમારું ખેતર',
  },
};

export function getWeatherCopy(languageId: string): WeatherCopy {
  return WEATHER[languageId] ?? WEATHER.en;
}
