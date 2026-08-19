const { fetchWeatherApi } = require('openmeteo');
const { cacheGet, cacheKey, cacheSet } = require('./cache');
const { devError, devLog } = require('./devLog');

const OPEN_METEO_URL = 'https://api.open-meteo.com/v1/forecast';
const HOURLY_VARS =
  'temperature_2m,relative_humidity_2m,precipitation,weather_code,wind_speed_10m,precipitation_probability';

function num(value, fallback = 0) {
  const n = Number(value);
  return Number.isFinite(n) ? n : fallback;
}

function values(variable) {
  if (!variable || typeof variable.valuesArray !== 'function') {
    return [];
  }
  const list = variable.valuesArray();
  return list ? Array.from(list) : [];
}

function minMax(list) {
  const nums = list.map((value) => num(value)).filter((value) => Number.isFinite(value));
  if (nums.length === 0) {
    return { min: 0, max: 0 };
  }
  return { min: Math.min(...nums), max: Math.max(...nums) };
}

function daySlice(hourly, start, end) {
  return hourly.slice(start, end);
}

function currentIndex(hourly, length) {
  const start = Number(hourly.time());
  const interval = Number(hourly.interval()) || 3600;
  if (!Number.isFinite(start) || length < 1) {
    return 0;
  }
  const idx = Math.floor((Date.now() / 1000 - start) / interval);
  return Math.min(Math.max(idx, 0), length - 1);
}

async function getFieldWeather(latitude, longitude) {
  const lat = Number(latitude);
  const lon = Number(longitude);
  if (!Number.isFinite(lat) || !Number.isFinite(lon)) {
    throw new Error('Field latitude and longitude are required.');
  }

  const key = `wx:${cacheKey(lat, lon)}`;
  const cached = cacheGet(key);
  if (cached) {
    devLog('weather', `cache hit ${key}`);
    return cached;
  }

  const params = {
    latitude: lat,
    longitude: lon,
    hourly: HOURLY_VARS,
    forecast_days: 3,
    timezone: 'auto',
  };

  try {
    const responses = await fetchWeatherApi(OPEN_METEO_URL, params);
    const response = responses[0];
    if (!response) {
      throw new Error('Open-Meteo returned no weather for this field.');
    }

    const hourly = response.hourly();
    if (!hourly) {
      throw new Error('Open-Meteo returned incomplete weather data.');
    }

    const temperature = values(hourly.variables(0));
    const humidity = values(hourly.variables(1));
    const precipitation = values(hourly.variables(2));
    const weatherCode = values(hourly.variables(3));
    const windSpeed = values(hourly.variables(4));
    const rainChance = values(hourly.variables(5));

    if (temperature.length < 24) {
      throw new Error('Open-Meteo returned incomplete weather data.');
    }

    const now = currentIndex(hourly, temperature.length);

    const today = minMax(daySlice(temperature, 0, 24));
    const day2 = minMax(daySlice(temperature, 24, 48));
    const day3 = minMax(daySlice(temperature, 48, 72));
    const rainDay = (start, end) => Math.max(0, ...daySlice(rainChance, start, end).map((value) => num(value)));

    devLog('weather', `open-meteo hourly lat=${lat} lon=${lon} hours=${temperature.length}`);

    const payload = {
      c_temp: num(temperature[now]),
      c_humidity: num(humidity[now]),
      c_rain: num(rainChance[now]),
      c_precipitation: num(precipitation[now]),
      c_weather_code: num(weatherCode[now]),
      c_wind_speed: num(windSpeed[now]),
      today_temp_low: today.min,
      today_temp_high: today.max,
      today_rain: rainDay(0, 24),
      d2_temp_low: day2.min,
      d2_temp_high: day2.max,
      d2_rain: rainDay(24, 48),
      d3_temp_low: day3.min,
      d3_temp_high: day3.max,
      d3_rain: rainDay(48, 72),
      hourly: {
        temperature_2m: temperature,
        relative_humidity_2m: humidity,
        precipitation,
        weather_code: weatherCode,
        wind_speed_10m: windSpeed,
        precipitation_probability: rainChance,
      },
      latitude: lat,
      longitude: lon,
      updatedAt: new Date().toISOString(),
    };
    cacheSet(key, payload);
    return payload;
  } catch (error) {
    devError('weather', 'open-meteo failed', error);
    throw error;
  }
}

module.exports = { getFieldWeather, OPEN_METEO_URL, HOURLY_VARS };
