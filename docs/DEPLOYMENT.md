# Deployment

## Local development

```bash
pnpm install
pnpm --filter @eagle/api dev                      # :8787 (deterministic mode w/o key)
FIREWORKS_API_KEY=fw_... pnpm --filter @eagle/api dev
pnpm --filter @eagle/web dev                      # :5173 (proxies /api → 8787)
```

Environment (apps/api): `FIREWORKS_API_KEY`, `FIREWORKS_BASE`
(default `https://api.fireworks.ai/inference`), `PORT` (default 8787).

## VPS (existing Hostinger box, hardened)

1. **Frontend** — `pnpm --filter @eagle/web build` → static `dist/` served by
   nginx under `/eagleforge/` (SPA fallback), assets cached.
2. **API** — `apps/api` as a systemd service (or container in its own slice,
   MemoryMax-capped per house pattern), bound to `127.0.0.1:8787`; nginx
   proxies `/eagleforge/api/ → 127.0.0.1:8787`.
3. **Launcher** — entry in the platform `deployment/hub/apps.json` + gated
   nginx subpath per the house recipe; certbot TLS already on the box.
4. **Secrets** — `FIREWORKS_API_KEY` in a root-owned env file (0600), read by
   the service; BYOK user keys never stored server-side in v1.
5. **Optional** — Eagle engine gateway token enables the Mortar/Perspective/z3
   remote capabilities over loopback.

## Access modes (product)

- **Instant trial** — rate-limited server-managed Fireworks requests + real
  local tools.
- **BYOK** — user connects their own Fireworks/Anthropic/OpenAI key (secure
  connection; keys stay client-session or encrypted server-side).
- **Self-hosted** — clone, run locally; deterministic mode works with no key.

## Cost discipline

Static delivery + local WASM/browser execution + rate-limited demo access =
nearly zero marginal cost per visitor for the common path.
