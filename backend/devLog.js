const enabled = process.env.NODE_ENV !== 'production';

function line(scope, message) {
  return `[${scope}] ${message}`;
}

function devLog(scope, message) {
  if (!enabled) {
    return;
  }
  console.log(line(scope, message));
}

function devError(scope, message, error) {
  if (!enabled) {
    return;
  }
  const name = error?.name || error?.Code || '';
  const detail = error?.message || String(error || '');
  console.error(line(scope, name ? `${message} (${name}: ${detail})` : `${message}: ${detail}`));
}

module.exports = { enabled, devLog, devError };
