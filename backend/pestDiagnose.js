const { predictLeaf } = require('./cnnClient');
const { humanize } = require('./ysClient');
const { getObjectBytes } = require('./s3Store');
const { devError, devLog } = require('./devLog');

const DEFAULT_QUESTION =
  'Tell me the probable disease from this leaf reading, and explain practical treatment steps the farmer should take.';

const IRRELEVANT_REPLY =
  'This topic is outside what I can help with. '
  + 'Please ask about your farm — crops, fertilizer, yield, budget, soil, '
  + 'plant disease, irrigation, weather for the field, crop plans, or farm schemes.';

function isCnnOther(cnn) {
  if (cnn?.is_other === true) {
    return true;
  }
  return [cnn?.label, cnn?.raw_predicted_class].some((name) => {
    const normalized = String(name || '')
      .trim()
      .toLowerCase()
      .replace(/[_-]+/g, ' ');
    return normalized === 'other' || normalized === 'others' || normalized.startsWith('other ');
  });
}

function formatLabel(label) {
  return String(label || 'Unknown')
    .replace(/_/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function severityFromCnn(cnn) {
  if (!cnn?.is_confident) {
    return 'moderate';
  }
  const label = String(cnn.label || '').toLowerCase();
  if (label.includes('healthy')) {
    return 'low';
  }
  if (label.includes('late') || label.includes('early_blight') || label.includes('mosaic')) {
    return 'high';
  }
  return 'moderate';
}

function confidenceBand(cnn) {
  if (!cnn?.is_confident) {
    return 'low';
  }
  const conf = Number(cnn.confidence) || 0;
  return conf >= 0.75 ? 'medium' : 'low';
}

function splitTreatmentLines(answer) {
  const text = String(answer || '').trim();
  if (!text) {
    return [];
  }
  const lines = text
    .split(/\n+/)
    .map((line) => line.replace(/^[\s*•\-–—\d.)]+/, '').replace(/\*\*/g, '').trim())
    .filter((line) => line.length > 12);
  const actionish = lines.filter((line) =>
    /\b(apply|spray|remove|treat|use|water|avoid|check|neem|fungicide|isolate|burn)\b/i.test(
      line,
    ),
  );
  if (actionish.length) {
    return actionish.slice(0, 6);
  }
  return lines.slice(0, 4);
}

function fallbackTreatment(cnn) {
  const label = formatLabel(cnn?.label || cnn?.raw_predicted_class);
  const healthy = /healthy/i.test(label);
  if (!cnn?.is_confident) {
    return [
      'Retake a clear close-up of the affected leaf in daylight.',
      'Compare nearby plants and note how fast the spots are spreading.',
      'Ask a local agri officer before using chemical spray.',
    ];
  }
  if (healthy) {
    return [
      'Keep scouting every few days for new spots or insects.',
      'Maintain clean irrigation and avoid water splash on leaves.',
      'Remove damaged lower leaves so air can move through the crop.',
    ];
  }
  return [
    `Focus care on the likely issue: ${label}.`,
    'Remove badly infected leaves and keep them out of the compost.',
    'Use a recommended fungicide or bio-control for this symptom after local advice.',
    'Improve airflow and avoid evening overhead watering.',
  ];
}

function buildCnnFusion(cnn) {
  return {
    intent: {
      intents: ['disease'],
      wants: ['disease'],
      needs_cnn: true,
      needs_prediction: false,
      needs_rag: false,
    },
    models_called: ['cnn'],
    cnn_health: {
      label: cnn.label,
      confidence: cnn.confidence,
      is_confident: cnn.is_confident,
      is_other: Boolean(cnn.is_other),
      raw_predicted_class: cnn.raw_predicted_class,
      threshold: cnn.threshold,
    },
  };
}

/**
 * Pest Quick Help: CNN classify image, then LLM explains disease + treatment.
 * Does not call brain fusion, RAG, or prediction.
 */
async function diagnosePest({ imageBytes, filename = 'leaf.jpg', question } = {}) {
  if (!imageBytes || !imageBytes.length) {
    const error = new Error('A crop leaf image is required.');
    error.status = 400;
    throw error;
  }

  const cnn = await predictLeaf(imageBytes, filename);
  if (isCnnOther(cnn)) {
    const answer = IRRELEVANT_REPLY;
    devLog('pest', `diagnose label=${cnn.label} other=true skipped llm`);
    return {
      diagnosis: {
        label: cnn.label,
        raw_predicted_class: cnn.raw_predicted_class,
        confidence: cnn.confidence,
        is_confident: cnn.is_confident,
        is_other: true,
        threshold: cnn.threshold,
      },
      report: {
        id: `pest-${Date.now().toString(36)}`,
        possibleCategory: 'Irrelevant content',
        confidence: 'low',
        confidenceScore: Number(cnn.confidence) || 0,
        isConfident: false,
        severity: 'low',
        explanation: answer,
        actions: [],
        prevention: [],
        rawPredictedClass: formatLabel(cnn.raw_predicted_class),
      },
      answer,
      via: ['cnn'],
      irrelevant: true,
    };
  }

  const fusion = buildCnnFusion(cnn);
  const ask =
    (typeof question === 'string' && question.trim()) || DEFAULT_QUESTION;

  let answer = '';
  try {
    const humanized = await humanize({ question: ask, fusion });
    answer = typeof humanized?.answer === 'string' ? humanized.answer.trim() : '';
  } catch (error) {
    devError('pest', 'LLM explain failed; using CNN-only fallback', error);
    answer = '';
  }

  const label = formatLabel(cnn.label || cnn.raw_predicted_class);
  const treatment = splitTreatmentLines(answer);
  const actions = treatment.length ? treatment : fallbackTreatment(cnn);

  if (!answer) {
    answer = cnn.is_confident
      ? `The leaf reading points to **${label}** (about ${Math.round(
          (Number(cnn.confidence) || 0) * 100,
        )}% confidence). Follow the treatment steps below and confirm with a local expert if the crop worsens.`
      : `The photo was unclear for a firm disease name (top guess was **${formatLabel(
          cnn.raw_predicted_class,
        )}**). Use clearer leaf photos and the care steps below meanwhile.`;
  }

  const report = {
    id: `pest-${Date.now().toString(36)}`,
    possibleCategory: label,
    confidence: confidenceBand(cnn),
    confidenceScore: Number(cnn.confidence) || 0,
    isConfident: Boolean(cnn.is_confident),
    severity: severityFromCnn(cnn),
    explanation: answer,
    actions,
    prevention: [
      'Rotate crops when possible and clear fallen infected leaves.',
      'Water at the base in the morning so leaves dry faster.',
      'Scout weekly after rain for early spots.',
    ],
    rawPredictedClass: formatLabel(cnn.raw_predicted_class),
  };

  devLog('pest', `diagnose label=${label} conf=${cnn.confidence}`);
  return {
    diagnosis: {
      label: cnn.label,
      raw_predicted_class: cnn.raw_predicted_class,
      confidence: cnn.confidence,
      is_confident: cnn.is_confident,
      is_other: Boolean(cnn.is_other),
      threshold: cnn.threshold,
    },
    report,
    answer,
    via: ['cnn', answer ? 'llm' : 'cnn_fallback'],
  };
}

async function diagnosePestFromBody({ image_base64, mime, s3_key, question } = {}) {
  let bytes;
  let filename = 'leaf.jpg';
  if (typeof s3_key === 'string' && s3_key.trim()) {
    bytes = await getObjectBytes(s3_key.trim());
    filename = s3_key.split('/').pop() || filename;
  } else if (typeof image_base64 === 'string' && image_base64.trim()) {
    bytes = Buffer.from(image_base64.trim(), 'base64');
    if (mime && String(mime).includes('png')) {
      filename = 'leaf.png';
    }
  } else {
    const error = new Error('image_base64 or s3_key is required');
    error.status = 400;
    throw error;
  }
  return diagnosePest({ imageBytes: bytes, filename, question });
}

module.exports = {
  diagnosePest,
  diagnosePestFromBody,
  buildCnnFusion,
};
