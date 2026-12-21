/**
 * BYOK key resolution (pure, unit-tested).
 *
 * PUBLIC DEFAULT (allowServerKey = false): the server-held env key is NEVER
 * used for a request that carries no client bearer — a public site must not
 * subsidise anonymous usage. Visitors bring their own key; a valid client
 * bearer (fw_…) always wins and bills the user's own quota.
 *
 * The env key serves only when the operator opts in explicitly:
 * SERVER_KEY_FALLBACK=1 on apps/api — local dev or a PRIVATE deployment.
 * Keys are never logged anywhere.
 */
const CLIENT_KEY_RE = /^Bearer (fw_[A-Za-z0-9_-]{20,})$/;

function isValidClientKey(key) {
  return /^fw_[A-Za-z0-9_-]{20,}$/.test(key);
}

/** Returns { key, source } or { key: null, source: 'none' }. `policy.allowServerKey` is the explicit dev/private opt-in. */
function resolveUpstreamKey(serverKey, authHeader, policy = {}) {
  const match = CLIENT_KEY_RE.exec(String(authHeader ?? ''));
  if (match) return { key: match[1], source: 'client' };
  if (policy?.allowServerKey === true && serverKey && isValidClientKey(serverKey)) return { key: serverKey, source: 'server' };
  return { key: null, source: 'none' };
}

/** Scrubs any fw_ key patterns from text returned to clients or logged. */
function scrub(text) {
  return String(text ?? '').replace(/fw_[A-Za-z0-9_-]{8,}/g, 'fw_[redacted]');
}

const ZAI_KEY_RE = /^[A-Za-z0-9]{8,64}\.[A-Za-z0-9._-]{8,64}$/;
const ZAI_BASES = {
  coding: 'https://api.z.ai/api/coding/paas/v4',
  api: 'https://api.z.ai/api/paas/v4',
};

function isValidZaiKey(key) {
  return ZAI_KEY_RE.test(String(key ?? ''));
}

function zaiBaseFor(plan) {
  return ZAI_BASES[plan] ?? null;
}

/** Known-good GLM sets per plan — used when the provider catalog endpoint is unavailable (chat-only plans). */
const ZAI_KNOWN_MODELS = {
  coding: ['glm-5.4', 'glm-5.3', 'glm-5.3-flash', 'glm-4.6'],
  api: ['glm-5.4', 'glm-5.3', 'glm-5.3-flash', 'glm-4.6'],
};

function zaiKnownModels(plan) {
  return ZAI_KNOWN_MODELS[plan] ?? [];
}

export { resolveUpstreamKey, scrub, isValidClientKey, isValidZaiKey, zaiBaseFor, zaiKnownModels };
