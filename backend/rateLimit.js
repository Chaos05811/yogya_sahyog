const hits = new Map();
const WINDOW_MS = 60 * 1000;
const MAX = 20;

function allow(uuid) {
  const key = uuid || 'anon';
  const now = Date.now();
  const list = (hits.get(key) || []).filter((t) => now - t < WINDOW_MS);
  if (list.length >= MAX) {
    hits.set(key, list);
    return false;
  }
  list.push(now);
  hits.set(key, list);
  return true;
}

module.exports = { allow };
