/**
 * EagleForge — inference proxy (hardened).
 *
 * · exact-path allowlist: only POST /fw/v1/chat/completions
 * · model allowlist: open-weight competition set, normalized
 * · body-size cap 256 KB · max_tokens clamp 2000
 * · per-IP token bucket (20 burst / 10 per min) + per-IP daily demo budget
 * · CORS origin allowlist · key stays server-side
 * · streaming pass-through (SSE) — no buffering
 */
import http from 'node:http';
import { resolveUpstreamKey, scrub, isValidZaiKey, zaiBaseFor, zaiKnownModels } from './key.js';

const PORT = process.env.PORT ? Number(process.env.PORT) : 8787;
const FIREWORKS_API_KEY = process.env.FIREWORKS_API_KEY ?? '';
/**
 * PUBLIC DEFAULT: the server-held key is never handed to a visitor. Every
 * model / STT request must carry the visitor's own BYOK bearer. Set
 * SERVER_KEY_FALLBACK=1 ONLY for local dev or a private deployment.
 */
const SERVER_KEY_FALLBACK = process.env.SERVER_KEY_FALLBACK === '1';
const KEY_POLICY = { allowServerKey: SERVER_KEY_FALLBACK };
const MODEL_ACCESS = !FIREWORKS_API_KEY ? 'not-configured' : SERVER_KEY_FALLBACK ? 'fallback' : 'byok-only';
const NO_KEY_MSG = FIREWORKS_API_KEY && !SERVER_KEY_FALLBACK
  ? 'No Fireworks key on this request — this deployment is BYOK-only: add your own key in the Model Access panel. It is used for your calls only.'
  : 'No Fireworks key — add your own key in the Model Access panel (BYOK).';
const EAGLE_GATEWAY_URL = process.env.EAGLE_GATEWAY_URL ?? '';
const EAGLE_TOKEN = process.env.EAGLE_TOKEN ?? '';
const FW_BASE = process.env.FIREWORKS_BASE ?? 'https://api.fireworks.ai/inference';
const ALLOWED_ORIGINS = new Set([
  'https://srv1300765.hstgr.cloud',
  'http://localhost:5173', 'http://127.0.0.1:5173',
]);
const ALLOWED_MODELS = new Set([
  'accounts/fireworks/models/deepseek-v4p1-flash-1214',
  'accounts/fireworks/models/glm-5p3-flash',
  'accounts/fireworks/models/glm-5p3',
  'accounts/fireworks/models/glm-latest',
  'deepseek-v4p1-flash-1214', 'glm-5p3-flash', 'glm-5p3', 'glm-latest',
  'auto',
]);
const MAX_BODY = 256 * 1024;
const MAX_TOKENS = 2000;
const BUCKET_CAPACITY = 20, BUCKET_REFILL_PER_MIN = 10;
const DAILY_DEMO_BUDGET = 300;

const buckets = new Map(); // ip -> { tokens, last }
const daily = new Map();   // ip -> { day, count }

function allowRequest(ip) {
  const now = Date.now();
  let b = buckets.get(ip);
  if (!b) { b = { tokens: BUCKET_CAPACITY, last: now }; buckets.set(ip, b); }
  b.tokens = Math.min(BUCKET_CAPACITY, b.tokens + ((now - b.last) / 60000) * BUCKET_REFILL_PER_MIN);
  b.last = now;
  if (b.tokens < 1) return false;
  b.tokens -= 1;
  const day = new Date().toISOString().slice(0, 10);
  let d = daily.get(ip);
  if (!d || d.day !== day) { d = { day, count: 0 }; daily.set(ip, d); }
  d.count += 1;
  return d.count <= DAILY_DEMO_BUDGET;
}

function cors(res, origin) {
  res.setHeader('access-control-allow-origin', ALLOWED_ORIGINS.has(origin) ? origin : '');
  res.setHeader('access-control-allow-headers', 'content-type, x-anthropic-api-key, x-openai-api-key, authorization');
  res.setHeader('access-control-allow-methods', 'GET, POST, OPTIONS');
}

const json = (res, code, body) => {
  const data = JSON.stringify(body);
  res.writeHead(code, { 'content-type': 'application/json', 'content-length': Buffer.byteLength(data) });
  res.end(data);
};

const server = http.createServer(async (req, res) => {
  const origin = String(req.headers.origin ?? '');
  cors(res, origin);
  if (req.method === 'OPTIONS') { res.writeHead(204); res.end(); return; }

  if (req.method === 'GET' && req.url === '/health') {
    json(res, 200, { ok: true, modelAccess: MODEL_ACCESS });
    return;
  }

  // Eagle engine gateway (Mortar / Perspective / z3 capabilities) — server-held bearer
  const em = req.url?.match(/^\/eagle\/(v1\/.+)$/);
  if (req.method === 'POST' && em) {
    if (!EAGLE_GATEWAY_URL || !EAGLE_TOKEN) {
      json(res, 503, { error: { message: 'Eagle gateway not configured on this deployment (E_UNAVAILABLE).' } });
      return;
    }
    let body = '';
    let sz = 0;
    for await (const chunk of req) { sz += chunk.length; if (sz > MAX_BODY) { json(res, 413, { error: { message: 'request too large' } }); return; } body += chunk; }
    const up = await fetch(`${EAGLE_GATEWAY_URL}/${em[1]}`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', authorization: `Bearer ${EAGLE_TOKEN}` },
      body,
    });
    res.writeHead(up.status, { 'content-type': up.headers.get('content-type') ?? 'application/json' });
    res.end(Buffer.from(await up.arrayBuffer()));
    return;
  }


  // ── Fireworks model catalog (BYOK or server key) ──
  if (req.method === 'GET' && req.url === '/fw/v1/models') {
    const upstreamKey = resolveUpstreamKey(FIREWORKS_API_KEY, req.headers.authorization, KEY_POLICY);
    if (!upstreamKey.key) {
      json(res, 503, { error: { message: NO_KEY_MSG } });
      return;
    }
    const up = await fetch(`${FW_BASE}/v1/models`, { headers: { authorization: `Bearer ${upstreamKey.key}` } });
    const text = await up.text();
    res.writeHead(up.status, { 'content-type': 'application/json' });
    res.end(up.status >= 400 ? scrub(text) : text);
    return;
  }

  // ── Z.ai (Coding Plan / API Plan) — client key required, glm-* allowlist ──
  const zai = req.url?.match(/^\/zai\/v1\/(models|chat\/completions)(\?plan=(coding|api))?$/);
  if (zai) {
    const action = zai[1];
    const plan = zai[3] ?? 'coding';
    const auth = /^Bearer (.+)$/.exec(String(req.headers.authorization ?? ''));
    const zaiKey = (auth?.[1] ?? '').trim();
    if (!isValidZaiKey(zaiKey)) {
      json(res, 401, { error: { message: `Add your Z.ai ${plan}-plan key in the Model Access panel (BYOK).` } });
      return;
    }
    const base = zaiBaseFor(plan);
    if (!base) { json(res, 400, { error: { message: 'unknown z.ai plan' } }); return; }
    const ip = req.socket.remoteAddress ?? 'unknown';
    if (action === 'chat/completions' && !allowRequest(ip)) {
      json(res, 429, { error: { message: 'Rate limit reached.' } });
      return;
    }
    let body;
    if (action === 'chat/completions') {
      let raw = '';
      let size = 0;
      for await (const chunk of req) {
        size += chunk.length;
        if (size > MAX_BODY) {
          req.resume(); // drain — an unanswered body hangs the client fetch
          json(res, 413, { error: { message: 'request too large' } });
          return;
        }
        raw += chunk;
      }
      try { body = JSON.parse(raw); } catch { json(res, 400, { error: { message: 'invalid JSON' } }); return; }
      const model = String(body.model ?? '');
      if (!/^glm-/i.test(model)) {
        json(res, 403, { error: { message: `model '${model}' is not allowed — Z.ai GLM models only (glm-*)` } });
        return;
      }
      if (Number(body.max_tokens ?? 0) > MAX_TOKENS) body.max_tokens = MAX_TOKENS;
    }
    const headers = { 'content-type': 'application/json', authorization: `Bearer ${zaiKey}` };
    const up = await fetch(base + '/' + action, {
      method: action === 'models' ? 'GET' : 'POST',
      headers,
      body: action === 'chat/completions' ? JSON.stringify(body) : undefined,
    });
    if (action === 'models' && !up.ok) {
      // Chat-only plans (e.g. Z.ai Coding Plan) do not expose GET /models — verify the key with a 1-token call instead.
      const ping = await fetch(base + '/chat/completions', {
        method: 'POST',
        headers,
        body: JSON.stringify({ model: plan === 'coding' ? 'glm-4.6' : 'glm-4.5-flash', messages: [{ role: 'user', content: 'ping' }], max_tokens: 1 }),
      });
      if (ping.ok) {
        json(res, 200, {
          object: 'list',
          data: zaiKnownModels(plan).map((id) => ({ id })),
          eagleNote: 'provider catalog endpoint unavailable for this plan — key verified via 1-token test call; list is the known model set',
        });
        return;
      }
      const pingText = await ping.text();
      res.writeHead(ping.status === 401 || ping.status === 403 ? 401 : up.status, { 'content-type': 'application/json' });
      res.end(scrub(pingText));
      return;
    }
    // Streamed completions pass through UNBUFFERED (SSE) — the browser shows the
    // model's reasoning live. The allowlist, rate limit and token cap above still
    // apply to the streamed request exactly as to a buffered one.
    if (action === 'chat/completions' && body?.stream && up.ok && up.body) {
      res.writeHead(up.status, { 'content-type': up.headers.get('content-type') ?? 'text/event-stream' });
      const reader = up.body.getReader();
      try {
        while (true) {
          const { done, value } = await reader.read();
          if (done) break;
          res.write(Buffer.from(value));
        }
      } catch { /* client vanished mid-stream */ }
      res.end();
      return;
    }
    const text = await up.text();
    res.writeHead(up.status, { 'content-type': up.headers.get('content-type') ?? 'application/json' });
    res.end(text);
    return;
  }

  // ── Fireworks audio transcription (server or BYOK key; 25MB cap) ──
  if (req.method === 'POST' && req.url === '/fw/v1/audio/transcriptions') {
    const ip = req.socket.remoteAddress ?? 'unknown';
    if (!allowRequest(ip)) {
      json(res, 429, { error: { message: 'Rate limit reached.' } });
      return;
    }
    const upstreamKey = resolveUpstreamKey(FIREWORKS_API_KEY, req.headers.authorization, KEY_POLICY);
    if (!upstreamKey.key) {
      json(res, 503, { error: { message: 'No Fireworks key on this request — speech-to-text needs your own key (BYOK, Model Access); local whisper works without one (E_UNAVAILABLE).' } });
      return;
    }
    const chunks = [];
    let size = 0;
    for await (const chunk of req) {
      size += chunk.length;
      if (size > 25 * 1024 * 1024) {
        json(res, 413, { error: { message: 'audio too large (25MB cap)' } });
        return;
      }
      chunks.push(chunk);
    }
    const form = new FormData();
    form.append('file', new Blob([Buffer.concat(chunks)]), 'audio.wav');
    form.append('model', 'whisper-v3');
    let up;
    try {
      up = await fetch(`${FW_BASE}/v1/audio/transcriptions`, { method: 'POST', headers: { authorization: `Bearer ${upstreamKey.key}` }, body: form });
    } catch (err) {
      json(res, 502, { error: { message: `upstream STT unreachable: ${String(err).slice(0, 120)}` } });
      return;
    }
    const text = await up.text();
    res.writeHead(up.status, { 'content-type': up.headers.get('content-type') ?? 'application/json' });
    res.end(up.status >= 400 ? scrub(text) : text);
    return;
  }

  // exact path only — no wildcard proxying
  if (req.method !== 'POST' || req.url !== '/fw/v1/chat/completions') {
    json(res, 404, { error: { message: 'not found' } });
    return;
  }

  const ip = req.socket.remoteAddress ?? 'unknown';
  if (!allowRequest(ip)) {
    json(res, 429, { error: { message: 'Demo rate limit / daily budget reached. Bring your own key (BYOK) or self-host to continue.' } });
    return;
  }

  // BYOK: a valid client bearer (fw_…) takes precedence — it bills the user's own quota.
  const upstreamKey = resolveUpstreamKey(FIREWORKS_API_KEY, req.headers.authorization, KEY_POLICY);
  if (!upstreamKey.key) {
    json(res, 503, { error: { message: NO_KEY_MSG } });
    return;
  }

  let raw = '';
  let size = 0;
  for await (const chunk of req) {
    size += chunk.length;
    if (size > MAX_BODY) { json(res, 413, { error: { message: 'request too large' } }); return; }
    raw += chunk;
  }

  let body;
  try { body = JSON.parse(raw); } catch { json(res, 400, { error: { message: 'invalid JSON' } }); return; }

  // model allowlist (normalize full account paths to their short form)
  const model = String(body.model ?? '');
  const short = model.replace('accounts/fireworks/models/', '');
  if (!ALLOWED_MODELS.has(model) && !ALLOWED_MODELS.has(short)) {
    json(res, 403, { error: { message: `model '${model}' is not in the open-weight allowlist for this deployment` } });
    return;
  }

  // enforce token budget
  if (Number(body.max_tokens ?? 0) > MAX_TOKENS) body.max_tokens = MAX_TOKENS;

  const upstream = await fetch(`${FW_BASE}/v1/chat/completions`, {
    method: 'POST',
    headers: {
      'content-type': 'application/json',
      authorization: `Bearer ${upstreamKey.key}`,
    },
    body: JSON.stringify(body),
  });

  res.writeHead(upstream.status, {
    'content-type': upstream.headers.get('content-type') ?? 'application/json',
    'access-control-allow-origin': ALLOWED_ORIGINS.has(origin) ? origin : '',
  });
  if (upstream.body) {
    const reader = upstream.body.getReader();
    try {
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        res.write(Buffer.from(value));
      }
    } catch { /* client vanished mid-stream */ }
    res.end();
  } else {
    res.end();
  }
});

server.listen(PORT, '0.0.0.0', () => console.log(`[eagleforge/api] :${PORT} (model: ${MODEL_ACCESS}, eagle-gateway: ${EAGLE_GATEWAY_URL ? 'configured' : 'off'}, allowlist enforced)`));
