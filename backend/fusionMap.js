const RESPONSE_TYPES = {
  disease: 'disease_analysis',
  advisory: 'advisory',
  best_crop: 'best_crop',
  knowledge: 'knowledge',
};

function firstIntent(fusion, intents) {
  const list = intents || fusion?.intent?.intents || [];
  return list.find((item) => item && item !== 'irrelevant') || list[0] || '';
}

function mapAnalysis(fusion) {
  const cnn = fusion?.cnn_health || fusion?.advisory?.cnn_health;
  const advisory = fusion?.advisory;
  const best = fusion?.best_crop?.best_crop || fusion?.best_crop;
  const analysis = {};
  if (advisory?.crop || best?.crop) {
    analysis.crop = advisory?.crop || best?.crop;
  }
  if (cnn?.label) {
    analysis.condition = cnn.label;
  }
  if (typeof cnn?.confidence === 'number') {
    analysis.confidence = cnn.confidence;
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
  if (intent === 'disease') {
    return 'Tomato leaf analysis';
  }
  if (intent === 'best_crop' || intent === 'advisory') {
    return 'Crop plan';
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
  };
  const analysis = mapAnalysis(fusion);
  if (analysis) {
    metadata.analysis = analysis;
  }
  return metadata;
}

module.exports = { mapLlmMetadata, titleFromIntent, firstIntent };
