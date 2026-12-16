# Deployment

## Local

```bash
pnpm install
pnpm --filter @eagle/api dev                      # :8787 (deterministic w/o key)
FIREWORKS_API_KEY=fw_... pnpm --filter @eagle/api dev
pnpm --filter @eagle/web dev                      # :5173 (proxies /eagleforge/api)
pnpm --filter @eagle/web test                     # 7 deterministic goldens
```

## CI

GitHub Actions (`.github/workflows/ci.yml`): pnpm/action-setup reads
`packageManager` from package.json (do not also set `version`), node 24,
`pnpm install --frozen-lockfile` → `pnpm -r typecheck` → web goldens → build.
esbuild builds are approved via `pnpm-workspace.yaml` `onlyBuiltDependencies`.

## VPS (Hostinger, hardened box)

1. **Frontend** — `pnpm --filter @eagle/web build` → rsync `dist/` →
   `/opt/ats/eagleforge/web/`, served by nginx under `/eagleforge/` (SPA
   fallback via index directive — no try_files/alias trap).
2. **API** — docker compose `docker-compose.eagleforge.yml`: node:24-alpine,
   `user 1000`, read-only rootfs, tmpfs /tmp, cap-dropped, loopback port
   `127.0.0.1:8787`, healthcheck wget /health.
3. **nginx** — via the ats-infrastructure template + `render-nginx.sh`:
   `/eagleforge/api/` → proxy (rate-limited), `/eagleforge/` → static alias.
4. **Launcher** — EagleForge card in `deployment/hub/apps.json`.
5. **Gates** — `tests/evals.sh && scripts/health-check.sh &&
   scripts/verify-security.sh` must pass after any change.

## Environment (apps/api)

| Variable | Purpose |
|---|---|
| `FIREWORKS_API_KEY` | enables model mode (absent = deterministic mode) |
| `FIREWORKS_BASE` | override inference base URL |
| `EAGLE_GATEWAY_URL` | Eagle engine gateway — enables document search / z3 caps |
| `EAGLE_TOKEN` | gateway bearer token |
| `PORT` | default 8787 |

## Data-handling honesty

CSV analysis, SQL, compute and image processing are fully browser-local.
Model inference sends bounded text context to Fireworks. Lens voice
recognition may use a browser-vendor service depending on browser. Mortar
document processing runs on the gateway (remote) when configured. The UI
labels each of these surfaces accurately.
