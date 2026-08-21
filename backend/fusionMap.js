const RESPONSE_TYPES = {
  disease: 'disease_analysis',
  advisory: 'advisory',
  best_crop: 'best_crop',
  knowledge: 'knowledge',
  planning: 'planning',
  greeting: 'greeting',
  irrelevant: 'off_topic',
};

function firstIntent(fusion, intents) {
  const list = intents || fusion?.intent?.intents || [];
  const preferred = [
    'planning',
    'disease',
    'advisory',
    'best_crop',
    'knowledge',
    'greeting',
    'irrelevant',
  ];
  for (const key of preferred) {
    if (list.includes(key)) {
      return key;
    }
  }
  return list.find((item) => item) || '';
}

function hasBudget(fusion) {
  const fromInputs = Number(fusion?.inputs?.budget);
  if (Number.isFinite(fromInputs) && fromInputs > 0) {
    return true;
  }
  const extracted = Number(fusion?.intent?.extracted?.budget);
  return Number.isFinite(extracted) && extracted > 0;
}

/** True only after budget handshake (or legacy specialist data + budget). */
function canCreatePlan(fusion, intents) {
  const list = Array.isArray(intents) ? intents : [];
  if (fusion?.greeting || fusion?.off_topic || fusion?.awaiting_budget || fusion?.awaiting_crop) {
    return false;
  }
  if (list.includes('greeting') || list.includes('irrelevant')) {
    return false;
  }
  if (fusion?.dialogue === 'awaiting_crop' || fusion?.intent?.dialogue === 'awaiting_crop') {
    return false;
  }
  if (fusion?.can_create_plan === true || fusion?.plan_ready === true) {
    return true;
  }
  if (fusion?.intent?.can_create_plan === true || fusion?.intent?.dialogue === 'plan_ready') {
    return true;
  }
  if (fusion?.dialogue === 'plan_ready') {
    return true;
  }

  // Legacy: specialist farm data + explicit budget already in fusion.
  if (!hasBudget(fusion)) {
    return false;
  }

  const advisory = fusion?.advisory;
  const best = fusion?.best_crop;
  const cnn = fusion?.cnn_health;

  const hasAdvisory =
    advisory &&
    (advisory.crop ||
      advisory.fertilizer ||
      advisory.budget ||
      advisory.yield_q_per_acre != null ||
      advisory.suitability);

  const ranked = best?.ranked_crops;
  const hasBest =
    best &&
    (best.best_crop?.crop ||
      best.crop ||
      best.best_crop ||
      (Array.isArray(ranked) && ranked.length > 0));

  const hasDisease = Boolean(cnn?.label) && list.includes('disease');

  return Boolean(hasAdvisory || hasBest || hasDisease || list.includes('planning'));
}

function mapAnalysis(fusion) {
  const cnn = fusion?.cnn_health || fusion?.advisory?.cnn_health;
  const advisory = fusion?.advisory;
  const best = fusion?.best_crop?.best_crop || fusion?.best_crop;
  const analysis = {};
  if (advisory?.crop || best?.crop || fusion?.inputs?.crop) {
    analysis.crop = advisory?.crop || best?.crop || fusion?.inputs?.crop;
  }
  if (cnn?.label) {
    analysis.condition = cnn.label;
  }
  if (typeof cnn?.confidence === 'number') {
    analysis.confidence = cnn.confidence;
  }
  if (fusion?.inputs?.budget != null) {
    analysis.budget = fusion.inputs.budget;
  }
  if (cnn) {
    if (cnn.is_confident === false) {
      analysis.severity = 'uncertain';
    } else if (String(cnn.label || '').toLowerCase().includes('healthy')) {
      analysis.severity = 'none';
    } else if (cnn.label) {
      analysis.severity = 'present';
    }
  }
  return Object.keys(analysis).length ? analysis : undefined;
}

function titleFromIntent(intent, question) {
  if (intent === 'greeting') {
    return 'Welcome';
  }
  if (intent === 'planning') {
    return 'Crop plan';
  }
  if (intent === 'disease') {
    return 'Tomato leaf analysis';
  }
  if (intent === 'best_crop' || intent === 'advisory') {
    return 'Crop advice';
  }
  const trimmed = (question || '').trim();
  if (!trimmed) {
    return 'New conversation';
  }
  return trimmed.length > 36 ? `${trimmed.slice(0, 36)}...` : trimmed;
}

function mapLlmMetadata(ys) {
  const fusion = ys.fusion || {};
  const intents = ys.intents || fusion.intent?.intents || [];
  const intent = firstIntent(fusion, intents);
  const metadata = {
    model: ys.model || 'qwen3:8b',
    fusion_id: ys.fusion_id || fusion.fusion_id,
    intent,
    response_type: RESPONSE_TYPES[intent] || intent || 'knowledge',
    models_called: ys.models_called || fusion.models_called || [],
    sources: ys.sources || [],
    dialogue: fusion.dialogue || fusion.intent?.dialogue || '',
    can_create_plan: canCreatePlan(fusion, intents),
  };
  const analysis = mapAnalysis(fusion);
  if (analysis) {
    metadata.analysis = analysis;
  }
  return metadata;
}

module.exports = { mapLlmMetadata, titleFromIntent, firstIntent, canCreatePlan };
