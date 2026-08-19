const { farmFields } = require('./chatService');
const { getUser, saveUserScheme } = require('./usersStore');
const { nowIso } = require('./ids');
const { devError, devLog } = require('./devLog');

const YS_RAG_URL = (process.env.YS_RAG_URL || 'http://127.0.0.1:8001').replace(/\/$/, '');
const TIMEOUT_MS = Number(process.env.YS_TIMEOUT_MS) || 180000;

function normalizeScheme(stored) {
  if (!stored) {
    return null;
  }
  if (Array.isArray(stored)) {
    return { state: '', schemes: stored, updated_at: '' };
  }
  return {
    state: stored.state || '',
    schemes: Array.isArray(stored.schemes) ? stored.schemes : [],
    updated_at: stored.updated_at || '',
  };
}

function schemeQuestion(state) {
  return (
    `Government farm schemes, subsidies, crop insurance, irrigation and farmer support available in ${state}, India.`
  );
}

function hitToScheme(hit, index) {
  const meta = hit?.metadata || {};
  const text = String(hit?.text || '');
  let name = String(meta.scheme_name || '').trim();
  if (!name && text.toLowerCase().startsWith('government scheme:')) {
    name = text.split('.', 1)[0].split(':').slice(1).join(':').trim();
  }
  if (!name) {
    name = String(meta.source || '').trim() || `Farm support ${index + 1}`;
  }
  const url = String(meta.source || '').startsWith('http') ? String(meta.source) : '';
  return {
    id: hit?.id || `${name}-${index}`,
    name,
    url,
    text,
    type: meta.type || 'knowledge',
  };
}

function payloadFromHits(state, json) {
  const hits = json.schemes || json.sources || [];
  const schemes = (json.schemes && json.schemes.length
    ? json.schemes
    : hits.map(hitToScheme)
  ).filter((item) => item && (item.text || item.name));
  return {
    state,
    question: json.question || schemeQuestion(state),
    schemes,
    sources: json.sources || hits,
  };
}

async function ragPost(path, body, signal) {
  const response = await fetch(`${YS_RAG_URL}${path}`, {
    method: 'POST',
    headers: { Accept: 'application/json', 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
    signal,
  });
  const json = await response.json().catch(() => ({}));
  return { response, json };
}

async function querySchemes(state) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
  const question = schemeQuestion(state);
  try {
    let { response, json } = await ragPost(
      '/schemes',
      { state, top_k: 40, generate_answer: false },
      controller.signal,
    );
    if (response.status === 404) {
      devLog('rag', '/schemes missing; using /query');
      ({ response, json } = await ragPost(
        '/query',
        { question, top_k: 20, generate_answer: false },
        controller.signal,
      ));
    }
    if (!response.ok) {
      const detail = json.detail || json.error || `YS RAG failed (${response.status})`;
      throw new Error(typeof detail === 'string' ? detail : JSON.stringify(detail));
    }
    const payload = payloadFromHits(state, json);
    devLog('rag', `schemes state=${state} count=${payload.schemes.length}`);
    return payload;
  } catch (error) {
    const cause = error?.cause?.code || error?.cause?.message || error?.message;
    if (error?.message === 'fetch failed' || error?.cause?.code === 'ECONNREFUSED') {
      throw new Error(
        `Could not reach RAG at ${YS_RAG_URL}. Start the fusion stack from YS! (python -m main). (${cause})`,
      );
    }
    throw error instanceof Error ? error : new Error(String(error));
  } finally {
    clearTimeout(timer);
  }
}

async function refreshFarmerSchemes(uuid) {
  const fields = await farmFields(uuid);
  const state = fields.state || '';
  if (!state) {
    const error = new Error('state is required. Save your farm location first.');
    error.status = 400;
    throw error;
  }
  const result = await querySchemes(state);
  const payload = {
    state: result.state || state,
    schemes: result.schemes || [],
    updated_at: nowIso(),
  };
  await saveUserScheme(uuid, payload);
  return payload;
}

async function savedSchemesForFarmer(uuid, { refresh = false } = {}) {
  if (!uuid) {
    const error = new Error('uuid is required');
    error.status = 400;
    throw error;
  }
  if (!refresh) {
    const user = await getUser(uuid);
    const saved = normalizeScheme(user?.scheme);
    if (saved) {
      return saved;
    }
  }
  return refreshFarmerSchemes(uuid);
}

module.exports = {
  querySchemes,
  refreshFarmerSchemes,
  savedSchemesForFarmer,
  YS_RAG_URL,
};
