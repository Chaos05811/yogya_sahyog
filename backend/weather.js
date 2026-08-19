const { fetchWeatherApi } = require('openmeteo');

const OPEN_METEO_URL = 'https://api.open-meteo.com/v1/forecast';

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

async function getFieldWeather(latitude, longitude) {
  const lat = Number(latitude);
  const lon = Number(longitude);
  if (!Number.isFinite(lat) || !Number.isFinite(lon)) {
    throw new Error('Field latitude and longitude are required.');
  }

  const params = {
    latitude: lat,
    longitude: lon,
    current: 'temperature_2m,relative_humidity_2m,precipitation,weather_code,wind_speed_10m',
    hourly: 'precipitation_probability',
    daily: 'temperature_2m_max,temperature_2m_min,precipitation_probability_max',
    forecast_days: 3,
    timezone: 'auto',
  };

  const responses = await fetchWeatherApi(OPEN_METEO_URL, params);
  const response = responses[0];
  if (!response) {
    throw new Error('Open-Meteo returned no weather for this field.');
  }

  const current = response.current();
  const hourly = response.hourly();
  const daily = response.daily();
  if (!current || !daily) {
    throw new Error('Open-Meteo returned incomplete weather data.');
  }

  // Variable indices must match the order in `params` above.
  const max = values(daily.variables(0));
  const min = values(daily.variables(1));
  const rain = values(daily.variables(2));
  const hourlyRain = hourly ? values(hourly.variables(0)) : [];

  if (max.length < 3 || min.length < 3) {
    throw new Error('Open-Meteo returned incomplete weather data.');
  }

  return {
    c_temp: num(current.variables(0)?.value()),
    c_humidity: num(current.variables(1)?.value()),
    c_rain: num(hourlyRain[0] ?? rain[0]),
    today_temp_low: num(min[0]),
    today_temp_high: num(max[0]),
    today_rain: num(rain[0]),
    d2_temp_low: num(min[1]),
    d2_temp_high: num(max[1]),
    d2_rain: num(rain[1]),
    d3_temp_low: num(min[2]),
    d3_temp_high: num(max[2]),
    d3_rain: num(rain[2]),
    latitude: lat,
    longitude: lon,
    updatedAt: new Date().toISOString(),
  };
}

module.exports = { getFieldWeather, OPEN_METEO_URL };
