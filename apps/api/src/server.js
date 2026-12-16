/**
 * Eagle Live — inference proxy (apps/api).
 * Holds the Fireworks key SERVER-SIDE, forwards BYOK provider headers,
 * never logs secrets. Deployed as its own service on the VPS.
 */
import http from 'node:http';

const PORT = process.env.PORT ? Number(process.env.PORT) : 8787;
const FIREWORKS_API_KEY = process.env.FIREWORKS_API_KEY ?? '';
const FW_BASE = process.env.FIREWORKS_BASE ?? 'https://api.fireworks.ai/inference';

const json = (res, code, body) => {
  const data = JSON.stringify(body);
  res.writeHead(code, {
    'content-type': 'application/json',
    'content-length': Buffer.byteLength(data),
    'access-control-allow-origin': '*',
    'access-control-allow-headers': 'content-type, x-anthropic-api-key, x-openai-api-key, authorization',
    'access-control-allow-methods': 'GET, POST, OPTIONS',
  });
  res.end(data);
};

const server = http.createServer(async (req, res) => {
  if (req.method === 'OPTIONS') { json(res, 204, {}); return; }

  if (req.url === '/health') { json(res, 200, { ok: true, modelAccess: FIREWORKS_API_KEY ? 'configured' : 'not-configured' }); return; }

  // POST /fw/v1/chat/completions — OpenAI-compatible proxy
  const m = req.url?.match(/^\/fw\/(v1\/.+)$/);
  if (req.method === 'POST' && m) {
    if (!FIREWORKS_API_KEY) {
      json(res, 503, { error: { message: 'Fireworks key not configured on the server — Eagle Live runs in deterministic mode.' } });
      return;
    }
    let body = '';
    for await (const chunk of req) body += chunk;
    const upstream = await fetch(`${FW_BASE}/${m[1]}`, {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        authorization: `Bearer ${FIREWORKS_API_KEY}`,
        // BYOK: provider keys pass through from the client when present
        ...(req.headers['x-anthropic-api-key'] ? { 'x-anthropic-api-key': req.headers['x-anthropic-api-key'] } : {}),
        ...(req.headers['x-openai-api-key'] ? { 'x-openai-api-key': req.headers['x-openai-api-key'] } : {}),
      },
      body,
    });
    res.writeHead(upstream.status, {
      'content-type': upstream.headers.get('content-type') ?? 'application/json',
      'access-control-allow-origin': '*',
    });
    const buf = Buffer.from(await upstream.arrayBuffer());
    res.end(buf);
    return;
  }

  json(res, 404, { error: { message: 'not found' } });
});

server.listen(PORT, () => console.log(`[eagle-live/api] listening on :${PORT} (model access: ${FIREWORKS_API_KEY ? 'configured' : 'deterministic mode'})`));
