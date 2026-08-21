const { devError, devLog } = require('./devLog');

const YS_LLM_URL = (process.env.YS_LLM_URL || 'http://127.0.0.1:8004').replace(/\/$/, '');
const TIMEOUT_MS = Number(process.env.YS_TIMEOUT_MS) || 180000;

function wrapYsError(error, action) {
  const cause = error?.cause?.code || error?.cause?.message || error?.message;
  if (error?.name === 'AbortError') {
    return new Error(`YS ${action} timed out after ${TIMEOUT_MS / 1000}s.`);
  }
  if (error?.message === 'fetch failed' || error?.cause?.code === 'ECONNREFUSED') {
    return new Error(
      `Could not reach YS LLM at ${YS_LLM_URL}. Start the fusion stack from YS! with conda env yt: python -m main. (${cause})`,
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

function splitSse(buffer) {
  const events = [];
  let rest = buffer.replace(/\r\n/g, '\n');
  let idx = rest.indexOf('\n\n');
  while (idx !== -1) {
    const raw = rest.slice(0, idx);
    rest = rest.slice(idx + 2);
    let event = 'message';
    const dataLines = [];
    raw.split('\n').forEach((line) => {
      if (line.startsWith('event:')) {
        event = line.slice(6).trim();
      } else if (line.startsWith('data:')) {
        dataLines.push(line.slice(5).trim());
      }
    });
    if (dataLines.length) {
      const text = dataLines.join('\n');
      let data = text;
      try {
        data = JSON.parse(text);
      } catch {
        // keep string
      }
      events.push({ event, data });
    }
    idx = rest.indexOf('\n\n');
  }
  return { events, rest };
}

async function chat(body) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
  try {
    const response = await fetch(`${YS_LLM_URL}/chat`, {
      method: 'POST',
      headers: { Accept: 'application/json', 'Content-Type': 'application/json' },
      body: JSON.stringify(compact(body)),
      signal: controller.signal,
    });
    const json = await response.json().catch(() => ({}));
    if (!response.ok) {
      throw new Error(json.detail || json.error || 'YS chat failed');
    }
    devLog('ys', `chat fusion=${json.fusion_id || json.fusion?.fusion_id || 'none'}`);
    return json;
  } catch (error) {
    const wrapped = wrapYsError(error, 'chat');
    devError('ys', 'chat failed', wrapped);
    throw wrapped;
  } finally {
    clearTimeout(timer);
  }
}

async function* chatStream(body) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
  try {
    const response = await fetch(`${YS_LLM_URL}/chat-stream`, {
      method: 'POST',
      headers: { Accept: 'text/event-stream', 'Content-Type': 'application/json' },
      body: JSON.stringify(compact(body)),
      signal: controller.signal,
    });
    if (!response.ok) {
      const json = await response.json().catch(() => ({}));
      throw new Error(json.detail || json.error || 'YS chat-stream failed');
    }
    if (!response.body) {
      throw new Error('YS chat-stream returned an empty body.');
    }
    const reader = response.body.getReader();
    const decoder = new TextDecoder();
    let buffer = '';
    while (true) {
      const { done, value } = await reader.read();
      if (done) {
        break;
      }
      buffer += decoder.decode(value, { stream: true });
      const split = splitSse(buffer);
      buffer = split.rest;
      for (const item of split.events) {
        yield item;
      }
    }
    if (buffer.trim()) {
      const split = splitSse(`${buffer}\n\n`);
      for (const item of split.events) {
        yield item;
      }
    }
  } catch (error) {
    const wrapped = wrapYsError(error, 'chat-stream');
    devError('ys', 'chat-stream failed', wrapped);
    throw wrapped;
  } finally {
    clearTimeout(timer);
  }
}

async function humanize(body) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
  try {
    const response = await fetch(`${YS_LLM_URL}/humanize`, {
      method: 'POST',
      headers: { Accept: 'application/json', 'Content-Type': 'application/json' },
      body: JSON.stringify(compact(body)),
      signal: controller.signal,
    });
    const json = await response.json().catch(() => ({}));
    if (!response.ok) {
      throw new Error(json.detail || json.error || 'YS humanize failed');
    }
    devLog('ys', `humanize fusion=${json.fusion_id || 'none'}`);
    return json;
  } catch (error) {
    const wrapped = wrapYsError(error, 'humanize');
    devError('ys', 'humanize failed', wrapped);
    throw wrapped;
  } finally {
    clearTimeout(timer);
  }
}

module.exports = { chat, chatStream, humanize, YS_LLM_URL, splitSse };
