const TTL_MS = Number(process.env.CACHE_TTL_MS) || 10 * 60 * 1000;
const store = new Map();

function cacheKey(lat, lon) {
  return `${Number(lat).toFixed(3)},${Number(lon).toFixed(3)}`;
}

function cacheGet(key) {
  const hit = store.get(key);
  if (!hit) {
    return null;
  }
  if (Date.now() > hit.exp) {
    store.delete(key);
    return null;
  }
  return hit.val;
}

function cacheSet(key, val) {
  store.set(key, { val, exp: Date.now() + TTL_MS });
}

module.exports = { cacheKey, cacheGet, cacheSet, TTL_MS };
