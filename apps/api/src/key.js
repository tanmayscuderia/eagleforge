/**
 * BYOK key resolution (pure, unit-tested).
 * A valid client bearer (fw_…) takes precedence — it bills the user's own
 * quota. The server key is the fallback. Keys are never logged anywhere.
 */
const CLIENT_KEY_RE = /^Bearer (fw_[A-Za-z0-9_-]{20,})$/;

function isValidClientKey(key) {
  return /^fw_[A-Za-z0-9_-]{20,}$/.test(key);
}

/** Returns { key, source } or { key: null, source: 'none' }. */
function resolveUpstreamKey(serverKey, authHeader) {
  const match = CLIENT_KEY_RE.exec(String(authHeader ?? ''));
  if (match) return { key: match[1], source: 'client' };
  if (serverKey && isValidClientKey(serverKey)) return { key: serverKey, source: 'server' };
  return { key: null, source: 'none' };
}

/** Scrubs any fw_ key patterns from text returned to clients or logged. */
function scrub(text) {
  return String(text ?? '').replace(/fw_[A-Za-z0-9_-]{8,}/g, 'fw_[redacted]');
}

module.exports = { resolveUpstreamKey, scrub, isValidClientKey };
