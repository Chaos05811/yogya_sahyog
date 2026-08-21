const { loadFarmContext, loadFarmContextFromCoords } = require('./farmContext');
const { devError, devLog } = require('./devLog');

const YS_PREDICTION_URL = (process.env.YS_PREDICTION_URL || 'http://127.0.0.1:8003').replace(
  /\/$/,
  '',
);
const TIMEOUT_MS = Number(process.env.YS_TIMEOUT_MS) || 180000;

const HECTARES_TO_ACRES = 2.47105;

const CROP_ALIASES = {
  barley: 'Barley',
  cotton: 'Cotton',
  'ground-nuts': 'Ground Nuts',
  'ground nuts': 'Ground Nuts',
  groundnuts: 'Ground Nuts',
  groundnut: 'Ground Nuts',
  maize: 'Maize',
  millets: 'Millets',
  'oil-seeds': 'Oil seeds',
  'oil seeds': 'Oil seeds',
  oilseeds: 'Oil seeds',
  mustard: 'Oil seeds',
  pulses: 'Pulses',
  sugarcane: 'Sugarcane',
  tobacco: 'Tobacco',
  wheat: 'Wheat',
  // Legacy UI ids mapped onto the nearest trained crop
  rice: 'Millets',
  paddy: 'Millets',
};

const DATASET_CROP_NAMES = new Set(Object.values(CROP_ALIASES));

const WARNING_PRECAUTIONS = {
  low_crop_suitability:
    'This crop may be a poor fit for the selected area — confirm with a local agriculture officer before buying fertilizer in bulk.',
  groundwater_stressed:
    'Groundwater is stressed here — irrigate carefully after fertilizer so nutrients are not wasted.',
  saline_soil:
    'Soil may be saline — prefer split doses and avoid heavy single applications.',
  rainfall_below_crop_need:
    'Rainfall looks short of crop need — irrigate lightly after applying fertilizer so nutrients reach the root zone.',
  heat_stress_risk:
    'Heat stress risk — apply fertilizer in cooler hours and irrigate soon after broadcasting.',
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
  const name = String(cropName || '').trim();
  if (DATASET_CROP_NAMES.has(name)) {
    return name;
  }
  const fromName = CROP_ALIASES[name.toLowerCase()];
  if (fromName) {
    return fromName;
  }
  return name || String(cropId || '').trim();
}

function gapLevel(gap) {
  const value = Number(gap);
  if (!Number.isFinite(value)) {
    return 'moderate';
  }
  if (value >= 40) {
    return 'high';
  }
  if (value >= 10) {
    return 'moderate';
  }
  return 'low';
}

function nutrientExplanation(code, level, gap, soilStats) {
  const need = level === 'high' ? 'higher' : level === 'moderate' ? 'moderate' : 'lower';
  const name = code === 'N' ? 'Nitrogen' : code === 'P' ? 'Phosphorus' : 'Potassium';
  const parts = [`${name} need looks ${need} for this field.`];
  if (soilStats?.available != null && Number.isFinite(Number(soilStats.available))) {
    parts.push(`Local soil available ≈ ${Number(soilStats.available).toFixed(1)} kg/ha.`);
  }
  if (soilStats?.required != null && Number.isFinite(Number(soilStats.required))) {
    parts.push(`Crop profile need ≈ ${Number(soilStats.required).toFixed(1)} kg/ha.`);
  }
  if (Number.isFinite(Number(gap))) {
    const gapV = Number(gap);
    if (gapV > 0) {
      parts.push(`Shortfall vs soil ≈ ${gapV.toFixed(1)} kg/ha.`);
    } else if (gapV < 0) {
      parts.push(`Soil surplus vs crop need ≈ ${Math.abs(gapV).toFixed(1)} kg/ha.`);
    } else {
      parts.push('Soil roughly matches crop nutrient need.');
    }
  }
  if (soilStats?.recommended != null && Number.isFinite(Number(soilStats.recommended))) {
    const doseLabel = code === 'N' ? 'N' : code === 'P' ? 'P₂O₅' : 'K₂O';
    parts.push(`Model ${doseLabel} dose ≈ ${Number(soilStats.recommended).toFixed(1)} kg/ha.`);
  }
  return parts.join(' ');
}

function buildNutrient(code, name, level, gap, soilStats) {
  return {
    code,
    name,
    level,
    unit: 'kg/ha',
    availableKgHa:
      soilStats?.available != null && Number.isFinite(Number(soilStats.available))
        ? Number(Number(soilStats.available).toFixed(2))
        : null,
    requiredKgHa:
      soilStats?.required != null && Number.isFinite(Number(soilStats.required))
        ? Number(Number(soilStats.required).toFixed(2))
        : null,
    gapKgHa: Number.isFinite(Number(gap)) ? Number(Number(gap).toFixed(2)) : null,
    recommendedKgHa:
      soilStats?.recommended != null && Number.isFinite(Number(soilStats.recommended))
        ? Number(Number(soilStats.recommended).toFixed(2))
        : null,
    explanation: nutrientExplanation(code, level, gap, soilStats),
  };
}

function enrichNutrientsFromSoil(nutrients, advisory) {
  if (!Array.isArray(nutrients) || !nutrients.length) {
    return nutrients;
  }
  const soil = advisory?.soil || {};
  const cropReq = advisory?.crop_requirements || {};
  const fert = advisory?.fertilizer || {};
  const gaps = advisory?.nutrient_gaps || {};
  const byCode = {
    N: {
      available: soil.available_n_kg_ha,
      required: cropReq.n_kg_ha,
      recommended: fert.n_kg_ha,
      gap: gaps.n,
    },
    P: {
      available: soil.available_p_kg_ha,
      required: cropReq.p_kg_ha,
      recommended: fert.p2o5_kg_ha,
      gap: gaps.p,
    },
    K: {
      available: soil.available_k_kg_ha,
      required: cropReq.k_kg_ha,
      recommended: fert.k2o_kg_ha,
      gap: gaps.k,
    },
  };

  return nutrients.map((item) => {
    const stats = byCode[item.code];
    if (!stats) {
      return item;
    }
    const alreadyRich =
      item.availableKgHa != null || item.requiredKgHa != null || item.recommendedKgHa != null;
    if (alreadyRich) {
      return item;
    }
    return buildNutrient(item.code, item.name, item.level || gapLevel(stats.gap), stats.gap, stats);
  });
}

function mapAdvisoryToRecommendation(advisory, { cropId, cropName, plantCount }) {
  if (advisory?.quick_help?.nutrients && advisory?.quick_help?.fertilizer) {
    const qh = advisory.quick_help;
    return {
      cropId,
      cropName: cropName || advisory.inputs?.crop || cropId,
      growthStage: qh.growthStage || 'vegetative',
      summary: qh.summary,
      nutrients: enrichNutrientsFromSoil(qh.nutrients, advisory),
      fertilizer: qh.fertilizer,
      timeline: qh.timeline || [],
      precautions: qh.precautions || [],
      placeLabel: qh.placeLabel,
      plantCount: plantCount || null,
      locationSource: advisory.locationSource || null,
      soil: advisory.soil || null,
      cropRequirements: advisory.crop_requirements || null,
      raw: {
        fertilizer: advisory.fertilizer,
        nutrient_gaps: advisory.nutrient_gaps,
        soil: advisory.soil,
        crop_requirements: advisory.crop_requirements,
        warnings: advisory.warnings,
        suitability: advisory.suitability,
      },
    };
  }

  const fert = advisory?.fertilizer || {};
  const gaps = advisory?.nutrient_gaps || {};
  const soil = advisory?.soil || {};
  const cropReq = advisory?.crop_requirements || {};
  const crop = cropName || advisory?.inputs?.crop || cropId || 'Crop';
  const grade = String(fert.name || 'Balanced NPK').trim();
  const nKg = Number(fert.n_kg_ha);
  const pKg = Number(fert.p2o5_kg_ha);
  const kKg = Number(fert.k2o_kg_ha);
  const doseParts = [];
  if (Number.isFinite(nKg)) {
    doseParts.push(`N ${nKg.toFixed(1)} kg/ha`);
  }
  if (Number.isFinite(pKg)) {
    doseParts.push(`P₂O₅ ${pKg.toFixed(1)} kg/ha`);
  }
  if (Number.isFinite(kKg)) {
    doseParts.push(`K₂O ${kKg.toFixed(1)} kg/ha`);
  }
  const dose =
    doseParts.length > 0
      ? `${doseParts.join(' · ')} (model dose)`
      : 'Follow local agriculture guidance for quantity';

  const nLevel = gapLevel(gaps.n);
  const pLevel = gapLevel(gaps.p);
  const kLevel = gapLevel(gaps.k);

  const place = advisory?.inputs?.location || {};
  const placeLabel = [place.town, place.district, place.state].filter(Boolean).join(', ');

  const precautions = [
    `Do not place urea or strong fertilizer directly on ${String(crop).toLowerCase()} seed or young roots.`,
    'Irrigate lightly after broadcasting fertilizer so nutrients reach the root zone.',
    'Wear gloves and wash hands after handling fertilizer bags.',
    'Avoid applying fertilizer just before heavy rain that may wash nutrients away.',
    'Confirm final bag quantity with a soil test or local agriculture officer before buying bulk stock.',
  ];
  for (const code of advisory?.warnings || []) {
    const text = WARNING_PRECAUTIONS[code];
    if (text && !precautions.includes(text)) {
      precautions.push(text);
    }
  }

  return {
    cropId,
    cropName: crop,
    growthStage: 'vegetative',
    summary: `${crop} in ${placeLabel || 'your field'}: model recommends ${grade}. Suitability ${
      advisory?.suitability?.category || 'unknown'
    }.`,
    nutrients: [
      buildNutrient('N', 'Nitrogen', nLevel, gaps.n, {
        available: soil.available_n_kg_ha,
        required: cropReq.n_kg_ha,
        recommended: fert.n_kg_ha,
      }),
      buildNutrient('P', 'Phosphorus', pLevel, gaps.p, {
        available: soil.available_p_kg_ha,
        required: cropReq.p_kg_ha,
        recommended: fert.p2o5_kg_ha,
      }),
      buildNutrient('K', 'Potassium', kLevel, gaps.k, {
        available: soil.available_k_kg_ha,
        required: cropReq.k_kg_ha,
        recommended: fert.k2o_kg_ha,
      }),
    ],
    fertilizer: {
      name: grade.includes(' ') ? grade : `Complex fertilizer ${grade}`,
      grade,
      dose,
      note: `ICAR reference ≈ N ${fert.icar_n_kg_ha ?? '—'} / P₂O₅ ${
        fert.icar_p2o5_kg_ha ?? '—'
      } / K₂O ${fert.icar_k2o_kg_ha ?? '—'} kg/ha.`,
    },
    timeline: [
      {
        id: 'basal',
        timing: 'At sowing / basal',
        title: `Apply basal share of ${grade}`,
        description:
          'Place phosphorus-rich basal dose near the root zone. Keep fertilizer off the seed.',
        state: 'current',
      },
      {
        id: 'topdress',
        timing: 'In 20–30 days',
        title: 'Top-dress nitrogen if growth is pale',
        description: `Split remaining nitrogen toward the model N dose (~${
          Number.isFinite(nKg) ? `${nKg.toFixed(0)} kg/ha` : 'local dose'
        }).`,
        state: 'upcoming',
      },
      {
        id: 'review',
        timing: 'Before flowering / grain fill',
        title: 'Review crop response',
        description: 'Check leaf colour and growth before any further application.',
        state: 'upcoming',
      },
    ],
    precautions,
    placeLabel: placeLabel || undefined,
    plantCount: plantCount || null,
    locationSource: advisory.locationSource || null,
    soil: advisory.soil || null,
    cropRequirements: advisory.crop_requirements || null,
    raw: {
      fertilizer: advisory.fertilizer,
      nutrient_gaps: advisory.nutrient_gaps,
      soil: advisory.soil,
      crop_requirements: advisory.crop_requirements,
      warnings: advisory.warnings,
      suitability: advisory.suitability,
    },
  };
}

async function callPrediction(path, payload, action) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
  try {
    const response = await fetch(`${YS_PREDICTION_URL}${path}`, {
      method: 'POST',
      headers: { Accept: 'application/json', 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
      signal: controller.signal,
    });
    const json = await response.json().catch(() => ({}));
    if (!response.ok) {
      const detail = formatApiDetail(json.detail) || json.error || `${action} prediction failed`;
      const err = new Error(detail);
      err.status = response.status;
      throw err;
    }
    return json;
  } catch (error) {
    const wrapped = wrapPredictionError(error, action);
    if (error?.status) {
      wrapped.status = error.status;
    }
    devError('prediction', `${action} failed`, wrapped);
    throw wrapped;
  } finally {
    clearTimeout(timer);
  }
}

async function callBudget(payload) {
  const json = await callPrediction('/budget', payload, 'budget');
  devLog('prediction', `budget crop=${payload.crop} total=${json.total}`);
  return json;
}

async function callAdvisory(payload) {
  const json = await callPrediction('/advisory', payload, 'advisory');
  devLog('prediction', `advisory crop=${payload.crop} fert=${json.fertilizer?.name}`);
  return json;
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

  // Financial estimate always uses the auth-saved farm location.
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

/**
 * Fertilizer Quick Help — uses either saved yogya location or a one-time session coordinate.
 * Session coords never overwrite the farmer profile.
 */
async function recommendFertilizer({
  uuid,
  cropId,
  cropName,
  plantCount,
  locationSource = 'saved',
  latitude,
  longitude,
  acres,
}) {
  if (!uuid) {
    throw new Error('uuid is required');
  }
  const displayName = String(cropName || '').trim() || String(cropId || '').trim();
  if (!displayName) {
    throw new Error('cropName or cropId is required');
  }

  const source = locationSource === 'session' ? 'session' : 'saved';
  let fields;
  if (source === 'session') {
    fields = await loadFarmContextFromCoords({
      latitude,
      longitude,
      acres,
    });
  } else {
    fields = await loadFarmContext(uuid);
  }

  if (!fields.state || !fields.district) {
    throw new Error(
      source === 'session'
        ? 'Could not resolve the mapped field. Try another spot or use your saved farm location.'
        : 'Save your farm location first so we can recommend fertilizer for your area.',
    );
  }
  if (!Number.isFinite(Number(fields.temp)) || !Number.isFinite(Number(fields.humidity))) {
    throw new Error('Could not load weather for this location. Try again in a moment.');
  }

  const acresValue = Number(acres);
  const modelAcres =
    Number.isFinite(acresValue) && acresValue > 0
      ? acresValue
      : Number.isFinite(Number(fields.acres)) && Number(fields.acres) > 0
        ? Number(fields.acres)
        : 1;

  const payload = {
    state: fields.state,
    district: fields.district,
    town: fields.town || fields.district,
    crop: modelCropName(cropId, displayName),
    temp: Number(fields.temp),
    humidity: Number(fields.humidity),
    rain: Number.isFinite(Number(fields.rain)) ? Number(fields.rain) : 0,
    acres: modelAcres,
    season: fields.season,
    year: fields.year,
  };

  const advisory = await callAdvisory(payload);
  advisory.locationSource = source;
  const { _saved_to: _ignored, ...clientAdvisory } = advisory;
  const recommendation = mapAdvisoryToRecommendation(clientAdvisory, {
    cropId,
    cropName: displayName,
    plantCount,
  });

  return {
    recommendation,
    placeLabel:
      recommendation.placeLabel ||
      [fields.town, fields.district, fields.state].filter(Boolean).join(', '),
    locationSource: source,
    acres: modelAcres,
    advisory: clientAdvisory,
  };
}

module.exports = {
  YS_PREDICTION_URL,
  estimateCultivationCost,
  recommendFertilizer,
  callBudget,
  callAdvisory,
  mapAdvisoryToRecommendation,
  modelCropName,
  toAcres,
};
