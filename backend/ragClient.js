const { loadFarmContext } = require('./farmContext');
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
    return { state: '', caste: '', schemes: stored, updated_at: '' };
  }
  return {
    state: stored.state || '',
    caste: stored.caste || '',
    schemes: Array.isArray(stored.schemes)
      ? stored.schemes.filter((item) => item && item.type === 'scheme')
      : [],
    updated_at: stored.updated_at || '',
  };
}

function schemeQuestion(state, caste) {
  const casteBit = caste ? ` for ${String(caste).toUpperCase()} farmers` : '';
  return (
    `Government farm schemes, subsidies, crop insurance, irrigation and farmer support available in ${state}, India${casteBit}.`
  );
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

/** RAG-only schemes query — never calls brain / CNN / prediction / LLM. */
async function querySchemes(state, caste) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
  try {
    const { response, json } = await ragPost(
      '/schemes',
      {
        state,
        caste: caste || undefined,
        top_k: 80,
        generate_answer: false,
      },
      controller.signal,
    );
    if (!response.ok) {
      const detail = json.detail || json.error || `YS RAG failed (${response.status})`;
      throw new Error(typeof detail === 'string' ? detail : JSON.stringify(detail));
    }
    const schemes = (Array.isArray(json.schemes) ? json.schemes : []).filter(
      (item) => item && item.type === 'scheme' && (item.name || item.text),
    );
    devLog('rag', `schemes state=${state} caste=${caste || '-'} count=${schemes.length}`);
    return {
      state: json.state || state,
      caste: json.caste || caste || '',
      question: json.question || schemeQuestion(state, caste),
      schemes,
    };
  } catch (error) {
    const cause = error?.cause?.code || error?.cause?.message || error?.message;
    if (error?.name === 'AbortError') {
      throw new Error(`YS RAG schemes timed out after ${TIMEOUT_MS / 1000}s.`);
    }
    if (error?.message === 'fetch failed' || error?.cause?.code === 'ECONNREFUSED') {
      throw new Error(
        `Could not reach RAG at ${YS_RAG_URL}. Start the fusion stack from YS! (python -m main --only rag). (${cause})`,
      );
    }
    throw error instanceof Error ? error : new Error(String(error));
  } finally {
    clearTimeout(timer);
  }
}

function normPlace(value) {
  return String(value || '')
    .trim()
    .toLowerCase()
    .replace(/\s+/g, ' ');
}

async function refreshFarmerSchemes(uuid) {
  const fields = await loadFarmContext(uuid);
  const user = await getUser(uuid);
  const state = fields.state || user?.state || '';
  const caste = typeof user?.caste === 'string' ? user.caste.trim().toLowerCase() : '';
  if (!state) {
    const error = new Error('state is required. Save your farm location first.');
    error.status = 400;
    throw error;
  }
  const result = await querySchemes(state, caste || undefined);
  const payload = {
    state: result.state || state,
    caste: result.caste || caste || '',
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
  const user = await getUser(uuid);
  if (!user) {
    const error = new Error('Farmer profile was not found. Please sign up again.');
    error.status = 404;
    throw error;
  }
  const currentCaste = typeof user.caste === 'string' ? user.caste.trim().toLowerCase() : '';
  const saved = normalizeScheme(user.scheme);

  // Use saved yogya place names — do not re-geocode on every schemes fetch.
  const currentState = user.state || '';

  const stale =
    !saved ||
    !saved.schemes.length ||
    (currentState && normPlace(saved.state) !== normPlace(currentState)) ||
    (saved.caste || '') !== (currentCaste || '');

  if (!refresh && saved && !stale) {
    return saved;
  }
  return refreshFarmerSchemes(uuid);
}

module.exports = {
  querySchemes,
  refreshFarmerSchemes,
  savedSchemesForFarmer,
  YS_RAG_URL,
};
