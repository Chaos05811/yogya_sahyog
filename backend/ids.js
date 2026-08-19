function padId(prefix, n) {
  const num = Number(n);
  const safe = Number.isFinite(num) && num > 0 ? Math.trunc(num) : 1;
  return `${prefix}_${String(safe).padStart(16, '0')}`;
}

function nowIso() {
  return new Date().toISOString();
}

module.exports = { padId, nowIso };
