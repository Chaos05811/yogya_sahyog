const enabled = process.env.NODE_ENV !== 'production';

function line(scope, message) {
  return `[${scope}] ${message}`;
}

function awsBits(error) {
  if (!error || typeof error !== 'object') {
    return '';
  }
  const parts = [];
  const name = error.name || error.Code;
  if (name) {
    parts.push(`name=${name}`);
  }
  if (error.$metadata?.httpStatusCode != null) {
    parts.push(`http=${error.$metadata.httpStatusCode}`);
  }
  if (error.$metadata?.requestId) {
    parts.push(`requestId=${error.$metadata.requestId}`);
  }
  if (error.$fault) {
    parts.push(`fault=${error.$fault}`);
  }
  if (error.status != null) {
    parts.push(`status=${error.status}`);
  }
  if (error.cause?.name || error.cause?.message) {
    parts.push(
      `cause=${error.cause.name || 'Error'}:${error.cause.message || ''}`.slice(0, 160),
    );
  }
  return parts.length ? ` | ${parts.join(' ')}` : '';
}

function devLog(scope, message) {
  if (!enabled) {
    return;
  }
  console.log(line(scope, message));
}

/** Always prints — use for failures you need to see in the terminal. */
function devError(scope, message, error) {
  const detail = error?.message || (error != null ? String(error) : '');
  const bits = awsBits(error);
  if (error != null && detail) {
    console.error(line(scope, `${message}: ${detail}${bits}`));
  } else {
    console.error(line(scope, `${message}${bits}`));
  }
}

module.exports = { enabled, devLog, devError };
