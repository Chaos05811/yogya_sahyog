const { devError, devLog } = require('./devLog');

const YS_PLANNING_URL = (process.env.YS_PLANNING_URL || 'http://127.0.0.1:8007').replace(
  /\/$/,
  '',
);
const TIMEOUT_MS = Number(process.env.YS_TIMEOUT_MS) || 180000;

function wrapPlanningError(error, action) {
  const cause = error?.cause?.code || error?.cause?.message || error?.message;
  if (error?.name === 'AbortError') {
    return new Error(`YS planning ${action} timed out after ${TIMEOUT_MS / 1000}s.`);
  }
  if (error?.message === 'fetch failed' || error?.cause?.code === 'ECONNREFUSED') {
    return new Error(
      `Could not reach YS planning at ${YS_PLANNING_URL}. Start YS with planning (python -m main). (${cause})`,
    );
  }
  return error instanceof Error ? error : new Error(String(error));
}

function compact(body) {
  const out = {};
  Object.entries(body || {}).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== '') {
      out[key] = value;
    }
  });
  return out;
}

async function planFromContext(body) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
  try {
    const response = await fetch(`${YS_PLANNING_URL}/plan-from-context`, {
      method: 'POST',
      headers: { Accept: 'application/json', 'Content-Type': 'application/json' },
      body: JSON.stringify(compact(body)),
      signal: controller.signal,
    });
    const json = await response.json().catch(() => ({}));
    if (!response.ok) {
      throw new Error(json.detail || json.error || 'YS planning failed');
    }
    devLog('planning', `plan crop=${json.crop || 'none'} done=${json.stage_progress?.done_count}`);
    return json;
  } catch (error) {
    const wrapped = wrapPlanningError(error, 'plan-from-context');
    devError('planning', 'plan-from-context failed', wrapped);
    throw wrapped;
  } finally {
    clearTimeout(timer);
  }
}

module.exports = { planFromContext, YS_PLANNING_URL };
