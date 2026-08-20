const { getUser, updatePlace } = require('./usersStore');
const { getFieldWeather } = require('./weather');
const { lookupPlace } = require('./geocode');
const { devError, devLog } = require('./devLog');

function currentSeason(date = new Date()) {
  const month = date.getMonth() + 1;
  if (month >= 6 && month <= 9) {
    return 'Kharif';
  }
  if (month >= 10 || month <= 3) {
    return 'Rabi';
  }
  return 'Zaid';
}

function rainMm(weather) {
  const hourly = weather?.hourly?.precipitation;
  if (Array.isArray(hourly) && hourly.length) {
    const today = hourly.slice(0, 24).reduce((sum, value) => sum + Number(value || 0), 0);
    if (Number.isFinite(today)) {
      return Math.round(today * 10) / 10;
    }
  }
  const fallback = Number(weather?.c_precipitation);
  return Number.isFinite(fallback) ? fallback : 0;
}

function asText(value) {
  return typeof value === 'string' ? value.trim() : '';
}

function coordsFromUser(user) {
  const lat = Number(user?.latitude ?? user?.coordinate?.latitude);
  const lon = Number(user?.longitude ?? user?.coordinate?.longitude);
  if (!Number.isFinite(lat) || !Number.isFinite(lon)) {
    return null;
  }
  return { latitude: lat, longitude: lon };
}

async function persistResolvedPlace(uuid, place) {
  if (!uuid || !place?.state || !place?.district) {
    return;
  }
  try {
    await updatePlace(uuid, {
      city: place.city || place.town,
      district: place.district,
      state: place.state,
      village: place.city || place.town,
    });
  } catch (error) {
    devError('farm', 'persist place skipped', error);
  }
}

/**
 * Load farm location from the yogya table. Weather uses saved land coordinates.
 * Geocode only fills missing city/district/state — never overwrites a saved place.
 */
async function loadFarmContext(uuid) {
  const user = await getUser(uuid);
  if (!user) {
    throw new Error('Farmer profile was not found. Please sign up again.');
  }

  const coord = coordsFromUser(user);
  let state = asText(user.state);
  let district = asText(user.district);
  let town = asText(user.city) || asText(user.village);

  let weather = null;
  if (coord) {
    try {
      weather = await getFieldWeather(coord.latitude, coord.longitude);
    } catch (error) {
      devError('farm', 'weather api failed', error);
    }

    if (!state || !district || !town) {
      try {
        const place = await lookupPlace(coord.latitude, coord.longitude);
        state = state || asText(place.state);
        district = district || asText(place.district);
        town = town || asText(place.city);
        if (state && district) {
          await persistResolvedPlace(uuid, {
            state,
            district,
            city: town,
          });
        }
      } catch (error) {
        devError('farm', 'geocode skipped', error);
      }
    }
  }

  const fields = {
    uuid,
    state: state || undefined,
    district: district || undefined,
    town: town || district || undefined,
    acres: typeof user.area === 'number' ? user.area : undefined,
    crop: user.crop || undefined,
    season: currentSeason(),
    year: new Date().getFullYear(),
    latitude: coord?.latitude,
    longitude: coord?.longitude,
    locationSource: 'saved',
  };

  if (weather) {
    fields.temp = weather.c_temp;
    fields.humidity = weather.c_humidity;
    fields.rain = rainMm(weather);
  }

  devLog(
    'farm',
    `context uuid=${uuid} state=${fields.state || '-'} district=${fields.district || '-'} weather=${
      weather ? 'ok' : 'missing'
    }`,
  );
  return fields;
}

/**
 * One-time location context for Fertilizer Advice only.
 * Geocodes + weather from the given coords and NEVER writes to the yogya user.
 */
async function loadFarmContextFromCoords({ latitude, longitude, acres } = {}) {
  const lat = Number(latitude);
  const lon = Number(longitude);
  if (!Number.isFinite(lat) || !Number.isFinite(lon)) {
    throw new Error('A map location is required for this fertilizer advice.');
  }

  let state = '';
  let district = '';
  let town = '';
  try {
    const place = await lookupPlace(lat, lon);
    state = asText(place.state);
    district = asText(place.district);
    town = asText(place.city);
  } catch (error) {
    devError('farm', 'session geocode failed', error);
  }

  let weather = null;
  try {
    weather = await getFieldWeather(lat, lon);
  } catch (error) {
    devError('farm', 'session weather failed', error);
  }

  const acresValue = Number(acres);
  const fields = {
    state: state || undefined,
    district: district || undefined,
    town: town || district || undefined,
    acres: Number.isFinite(acresValue) && acresValue > 0 ? acresValue : undefined,
    season: currentSeason(),
    year: new Date().getFullYear(),
    latitude: lat,
    longitude: lon,
    locationSource: 'session',
  };

  if (weather) {
    fields.temp = weather.c_temp;
    fields.humidity = weather.c_humidity;
    fields.rain = rainMm(weather);
  }

  if (!fields.state || !fields.district) {
    throw new Error(
      'Could not resolve state/district for the mapped field. Try another spot or use your saved farm location.',
    );
  }
  if (!Number.isFinite(Number(fields.temp)) || !Number.isFinite(Number(fields.humidity))) {
    throw new Error('Could not load weather for the mapped field. Try again in a moment.');
  }

  devLog(
    'farm',
    `session context state=${fields.state} district=${fields.district} weather=${weather ? 'ok' : 'missing'}`,
  );
  return fields;
}

async function farmFields(uuid) {
  return loadFarmContext(uuid);
}

module.exports = {
  currentSeason,
  rainMm,
  loadFarmContext,
  loadFarmContextFromCoords,
  farmFields,
  persistResolvedPlace,
};
