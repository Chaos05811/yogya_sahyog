const { loadFarmContext } = require('./farmContext');
const { devError, devLog } = require('./devLog');

const YS_PREDICTION_URL = (process.env.YS_PREDICTION_URL || 'http://127.0.0.1:8003').replace(
  /\/$/,
  '',
);
const TIMEOUT_MS = Number(process.env.YS_TIMEOUT_MS) || 180000;

const HECTARES_TO_ACRES = 2.47105;

const CROP_ALIASES = {
  rice: 'Millets',
  paddy: 'Millets',
  wheat: 'Wheat',
  cotton: 'Cotton',
  maize: 'Maize',
  groundnut: 'Ground Nuts',
  mustard: 'Oil seeds',
  sugarcane: 'Sugarcane',
};

function wrapPredictionError(error, action) {
  const cause = error?.cause?.code || error?.cause?.message || error?.message;
  if (error?.name === 'AbortError') {
    return new Error(`YS prediction ${action} timed out after ${TIMEOUT_MS / 1000}s.`);
  }
  if (error?.message === 'fetch failed' || error?.cause?.code === 'ECONNREFUSED') {
    return new Error(
      `Could not reach YS prediction at ${YS_PREDICTION_URL}. Start the fusion stack from YS! (python -m main). (${cause})`,
    );
  }
  return error instanceof Error ? error : new Error(String(error));
}

function formatApiDetail(detail) {
  if (!detail) {
    return '';
  }
  if (typeof detail === 'string') {
    return detail;
  }
  if (Array.isArray(detail)) {
    return detail
      .map((item) => item?.msg || item?.message || JSON.stringify(item))
      .filter(Boolean)
      .join('; ');
  }
  if (typeof detail === 'object') {
    return detail.msg || detail.message || JSON.stringify(detail);
  }
  return String(detail);
}

function toAcres(area, unit) {
  const value = Number(area);
  if (!Number.isFinite(value) || value <= 0) {
    throw new Error('area must be a positive number');
  }
  if (unit === 'hectare') {
    return value * HECTARES_TO_ACRES;
  }
  return value;
}

function modelCropName(cropId, cropName) {
  const fromId = CROP_ALIASES[String(cropId || '').trim().toLowerCase()];
  if (fromId) {
    return fromId;
  }
  const fromName = CROP_ALIASES[String(cropName || '').trim().toLowerCase()];
  if (fromName) {
    return fromName;
  }
  return String(cropName || cropId || '').trim();
}

async function callBudget(payload) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
  try {
    const response = await fetch(`${YS_PREDICTION_URL}/budget`, {
      method: 'POST',
      headers: { Accept: 'application/json', 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
      signal: controller.signal,
    });
    const json = await response.json().catch(() => ({}));
    if (!response.ok) {
      const detail = formatApiDetail(json.detail) || json.error || 'Budget prediction failed';
      const err = new Error(detail);
      err.status = response.status;
      throw err;
    }
    devLog('prediction', `budget crop=${payload.crop} total=${json.total}`);
    return json;
  } catch (error) {
    const wrapped = wrapPredictionError(error, 'budget');
    if (error?.status) {
      wrapped.status = error.status;
    }
    devError('prediction', 'budget failed', wrapped);
    throw wrapped;
  } finally {
    clearTimeout(timer);
  }
}

async function estimateCultivationCost({
  uuid,
  cropId,
  cropName,
  area,
  unit = 'acre',
  budget,
}) {
  if (!uuid) {
    throw new Error('uuid is required');
  }
  const budgetValue = Number(budget);
  if (!Number.isFinite(budgetValue) || budgetValue <= 0) {
    throw new Error('budget must be a positive number');
  }
  const areaValue = Number(area);
  if (!Number.isFinite(areaValue) || areaValue <= 0) {
    throw new Error('area must be a positive number');
  }
  const landUnit = unit === 'hectare' ? 'hectare' : 'acre';
  const acres = toAcres(areaValue, landUnit);
  const displayName = String(cropName || '').trim() || String(cropId || '').trim();
  if (!displayName) {
    throw new Error('cropName or cropId is required');
  }

  const fields = await loadFarmContext(uuid);

  if (!fields.state || !fields.district) {
    throw new Error('Save your farm location first so we can estimate costs for your area.');
  }
  if (!Number.isFinite(Number(fields.temp)) || !Number.isFinite(Number(fields.humidity))) {
    throw new Error('Could not load weather for your farm. Try again in a moment.');
  }

  const payload = {
    state: fields.state,
    district: fields.district,
    town: fields.town || fields.district,
    crop: modelCropName(cropId, displayName),
    temp: Number(fields.temp),
    humidity: Number(fields.humidity),
    rain: Number.isFinite(Number(fields.rain)) ? Number(fields.rain) : 0,
    acres,
    season: fields.season,
    year: fields.year,
    available_budget: budgetValue,
    crop_id: cropId || undefined,
    crop_display_name: displayName,
    area_input: areaValue,
    unit: landUnit,
  };

  const estimate = await callBudget(payload);
  const { _saved_to: _ignored, ...clientEstimate } = estimate;
  return clientEstimate;
}

module.exports = {
  YS_PREDICTION_URL,
  estimateCultivationCost,
  callBudget,
  modelCropName,
  toAcres,
};
