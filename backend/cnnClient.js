const { devError, devLog } = require('./devLog');

const YS_CNN_URL = (process.env.YS_CNN_URL || 'http://127.0.0.1:8002').replace(/\/$/, '');
const TIMEOUT_MS = Number(process.env.YS_TIMEOUT_MS) || 180000;

function wrapCnnError(error, action) {
  const cause = error?.cause?.code || error?.cause?.message || error?.message;
  if (error?.name === 'AbortError') {
    return new Error(`YS CNN ${action} timed out after ${TIMEOUT_MS / 1000}s.`);
  }
  if (error?.message === 'fetch failed' || error?.cause?.code === 'ECONNREFUSED') {
    return new Error(
      `Could not reach YS CNN at ${YS_CNN_URL}. Start the fusion stack (python -m main). (${cause})`,
    );
  }
  return error instanceof Error ? error : new Error(String(error));
}

/**
 * Call CNN /predict with raw image bytes. Does not touch brain, RAG, or prediction.
 */
async function predictLeaf(imageBytes, filename = 'leaf.jpg') {
  if (typeof FormData === 'undefined' || typeof Blob === 'undefined') {
    throw new Error('This Node runtime needs FormData/Blob (Node 18+).');
  }
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
  try {
    const form = new FormData();
    const blob = new Blob([imageBytes], { type: 'application/octet-stream' });
    form.append('image', blob, filename);

    const response = await fetch(`${YS_CNN_URL}/predict`, {
      method: 'POST',
      body: form,
      signal: controller.signal,
    });
    const json = await response.json().catch(() => ({}));
    if (!response.ok) {
      throw new Error(json.detail || json.error || 'YS CNN predict failed');
    }
    devLog(
      'cnn',
      `predict label=${json.label || '-'} conf=${json.confidence} ok=${json.is_confident}`,
    );
    return json;
  } catch (error) {
    const wrapped = wrapCnnError(error, 'predict');
    devError('cnn', 'predict failed', wrapped);
    throw wrapped;
  } finally {
    clearTimeout(timer);
  }
}

module.exports = { predictLeaf, YS_CNN_URL };
