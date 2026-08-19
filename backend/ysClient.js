const { devError, devLog } = require('./devLog');

const YS_LLM_URL = (process.env.YS_LLM_URL || 'http://127.0.0.1:8004').replace(/\/$/, '');
const TIMEOUT_MS = Number(process.env.YS_TIMEOUT_MS) || 180000;

async function chat(body) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
  try {
    const response = await fetch(`${YS_LLM_URL}/chat`, {
      method: 'POST',
      headers: { Accept: 'application/json', 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
      signal: controller.signal,
    });
    const json = await response.json().catch(() => ({}));
    if (!response.ok) {
      throw new Error(json.detail || json.error || 'YS chat failed');
    }
    devLog('ys', `chat fusion=${json.fusion_id || json.fusion?.fusion_id || 'none'}`);
    return json;
  } catch (error) {
    devError('ys', 'chat failed', error);
    throw error;
  } finally {
    clearTimeout(timer);
  }
}

async function chatImage(fields, imageBytes, filename) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
  try {
    const form = new FormData();
    Object.entries(fields).forEach(([key, value]) => {
      if (value !== undefined && value !== null && value !== '') {
        form.append(key, String(value));
      }
    });
    const blob = new Blob([imageBytes], { type: 'image/jpeg' });
    form.append('image', blob, filename || 'leaf.jpg');

    const response = await fetch(`${YS_LLM_URL}/chat-image`, {
      method: 'POST',
      body: form,
      signal: controller.signal,
    });
    const json = await response.json().catch(() => ({}));
    if (!response.ok) {
      throw new Error(json.detail || json.error || 'YS chat-image failed');
    }
    devLog('ys', `chat-image fusion=${json.fusion_id || json.fusion?.fusion_id || 'none'}`);
    return json;
  } catch (error) {
    devError('ys', 'chat-image failed', error);
    throw error;
  } finally {
    clearTimeout(timer);
  }
}

module.exports = { chat, chatImage, YS_LLM_URL };
