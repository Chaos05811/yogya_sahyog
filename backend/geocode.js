const { cacheGet, cacheKey, cacheSet } = require('./cache');
const { devLog } = require('./devLog');

const GOOGLE_GEOCODE_URL = 'https://maps.googleapis.com/maps/api/geocode/json';

function asString(value) {
  return typeof value === 'string' ? value.trim() : '';
}

function findComponent(components, type) {
  const match = components.find((item) => Array.isArray(item.types) && item.types.includes(type));
  return asString(match?.long_name);
}

async function lookupPlace(latitude, longitude) {
  const cacheId = `geo:${cacheKey(latitude, longitude)}`;
  const cached = cacheGet(cacheId);
  if (cached) {
    devLog('geocode', `cache hit ${cacheId}`);
    return cached;
  }

  const key = process.env.GOOGLE_MAPS_API_KEY;
  if (!key) {
    console.error('GOOGLE_MAPS_API_KEY is missing from backend/.env');
    return { city: '', district: '', state: '' };
  }

  const url = new URL(GOOGLE_GEOCODE_URL);
  url.searchParams.set('latlng', `${latitude},${longitude}`);
  url.searchParams.set('key', key);

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 8000);

  try {
    const response = await fetch(url, { signal: controller.signal });
    if (!response.ok) {
      throw new Error(`Google Geocoding failed (${response.status})`);
    }

    const data = await response.json();
    if (data.status !== 'OK' || !Array.isArray(data.results) || data.results.length === 0) {
      throw new Error(`Google Geocoding error: ${data.status || 'ZERO_RESULTS'}`);
    }

    const components = data.results[0].address_components || [];
    const place = {
      city:
        findComponent(components, 'locality') ||
        findComponent(components, 'postal_town') ||
        findComponent(components, 'sublocality') ||
        findComponent(components, 'administrative_area_level_3'),
      district:
        findComponent(components, 'administrative_area_level_2') ||
        findComponent(components, 'administrative_area_level_3'),
      state: findComponent(components, 'administrative_area_level_1'),
    };
    cacheSet(cacheId, place);
    return place;
  } catch (error) {
    console.error('Could not resolve city/district/state from coordinates:', error.message);
    return { city: '', district: '', state: '' };
  } finally {
    clearTimeout(timer);
  }
}

module.exports = { lookupPlace };
