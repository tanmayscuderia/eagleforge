# Deployment

## Build identity

Every production build embeds its commit: `dist/version.json`
(`{commit, builtAt}`) + `__EAGLEFORGE_BUILD__` (footer chip, Quality Lab).
After any deploy, run `pnpm quality:verify-deployment` — tested vs deployed
SHA must **match**; the result is recorded in the quality ledger.

## Local

```bash
pnpm install
pnpm --filter @eagle/api dev                      # :8787 (deterministic w/o key)
FIREWORKS_API_KEY=fw_... pnpm --filter @eagle/api dev
pnpm --filter @eagle/web dev                      # :5173 (proxies /eagleforge/api)
pnpm --filter @eagle/web test                     # 206 unit tests (217 workspace-wide: 206 web · 8 api · 3 mcp)
pnpm test:e2e                                     # 91 browser tests (85 + 6 llm-tier) · nightly live audit via quality-report
E2E_LOCAL=1 E2E_BASE_URL=http://127.0.0.1:4173/eagleforge/ pnpm test:e2e   # the LOCAL preview instead of live — BOTH vars, see below
pnpm quality:stamp quality/raw/unit-results.json quality/raw/browser-results.json quality/raw/model-evals.json   # bind evidence to the tree key
pnpm eval:models                                    # grounded model eval (blocked honestly without a key — see "Keying a model run")
```

**Local browser E2E needs BOTH env vars.** `E2E_LOCAL=1` makes Playwright start
a local `vite preview` on `127.0.0.1:4173`, but `baseURL` still defaults to the
**live deployment** unless `E2E_BASE_URL` says otherwise — `E2E_LOCAL=1` alone
runs the suite against LIVE. CI sets both (`E2E_TARGET: local-preview`); set
both locally too.

## CI

- `ci.yml` (every push/PR): install → typecheck → unit (JSON evidence) →
  build → **browser E2E against a local `vite preview`** (tests THIS commit;
  host pinned to 127.0.0.1) → quality ledger assembly → evidence artifact.
  `paths-ignore: quality/**, README.md` prevents report-commit loops.
- `quality-report.yml` (schedule/manual): **live deployment** SHA verification +
  smoke + model evals → bot commits `quality/latest.json` with `[skip ci]`.
- The runner network may be firewalled from the VPS — unreachable live checks
  record **BLOCKED**, never fake failures.

## Deploy + standing checks

```bash
pnpm sync:kit             # catalog + hosts from ONE EagleKit snapshot (committed)
pnpm sync:kit -- --app    # + rebuild the EagleKit static export into
                          #   apps/web/public/jellykit/app/ (gitignored; same
                          #   origin — required for kit embed runs, else they
                          #   fail honestly with E_KIT_ABSENT)
pnpm deploy:live          # build → preserve the live release as *.prev →
                          #   rsync web+api → restart container →
                          #   gate 1: version.json SHA === HEAD
                          #   gate 2: live smoke audit
                          #   A failed gate ROLLS BACK to *.prev automatically.
pnpm deploy:rollback      # manual: restore the preserved *.prev release
pnpm quality:live-audit   # the audit alone, any time
```

The deploy script runs `sync:kit` (catalog+hosts) before the web build and
skips the app export honestly when the sibling `../eaglekit` repo is absent;
run `pnpm sync:kit -- --app` on the deploy box when the embed surface should
ship. `deploy:live` builds the web app AFTER the kit export lands, so the
same-origin path ships in the same bundle.

The nightly `quality-report.yml` runs the same live smoke (identity, pitch
home + montage, AI pill, hub honest-rejection of a fake key through the real
proxy, pricing→VERIFIED with trust rings/dark hero/trace-rail markers, vault
labs, slider latency) — drift gets caught within a day, not by accident.

## VPS (Hostinger, hardened box)

1. **Frontend** — `pnpm --filter @eagle/web build` → rsync `dist/` →
   `/opt/ats/eagleforge/web/`. `dist/` includes `version.json` and
   `vendor/tesseract/` (~15 MB self-hosted OCR engine — keep it in the rsync).
2. **API** — docker compose `docker-compose.eagleforge.yml`: node:24-alpine,
   `user 1000`, read-only rootfs, tmpfs /tmp, cap-dropped, loopback port
   `127.0.0.1:8787`, healthcheck wget /health. Environment comes from
   `env_file: /opt/ats/eagleforge/api.env` (never from the repo). **A key
   added there takes effect only after the container is re-created** —
   `docker compose -f docker-compose.eagleforge.yml up -d api`, run from the
   directory that holds the compose file on the box — because `deploy:live`
   merely `docker restart`s the container and a restart does not re-read
   `env_file`.
3. **nginx** — via the ats-infrastructure template + `render-nginx.sh`:
   `/eagleforge/api/` → proxy (rate-limited), `/eagleforge/` → static alias.
   **Required:** `/etc/nginx/mime.types` must map `.mjs →
   application/javascript` (the pdf.js module worker is blocked by
   `nosniff`+octet-stream otherwise). Applied on this box 2026-12-16 —
   mirror into the ats-infrastructure template.
4. **Launcher** — EagleForge card in `deployment/hub/apps.json`.
5. **Gates** — typecheck + unit + `pnpm test:e2e` + `pnpm quality:verify-deployment`
   must pass; P0 failures block release promotion (docs/QUALITY-GATES.md).

## Environment (apps/api)

| Variable | Purpose |
|---|---|
| `FIREWORKS_API_KEY` | enables model mode (absent = deterministic mode) |
| `FIREWORKS_BASE` | override inference base URL |
| `EAGLE_GATEWAY_URL` | Eagle engine gateway — enables search / z3 / Mortar |
| `EAGLE_TOKEN` | gateway bearer token |
| `PORT` | default 8787 |

On the deployment these live in `/opt/ats/eagleforge/api.env` — the API
container's `env_file` (see the re-create note under **VPS**); locally, pass
them in the environment (`FIREWORKS_API_KEY=fw_... pnpm --filter @eagle/api dev`).
The web bundle never contains a key: the browser learns whether a server key
exists from the zero-token `/models` probe.

## Keying a model run (server key or BYOK)

- **Deployment** — add `FIREWORKS_API_KEY=fw_…` to `/opt/ats/eagleforge/api.env`
  on the box and **re-create** the API container (command under **VPS**). The
  app then decides with its zero-token `/models` probe — no key ever reaches
  the bundle or the logs.
- **Local eval BYOK** — `pnpm eval:models` reads `EVAL_FIREWORKS_KEY` or
  `FIREWORKS_API_KEY` from the environment, or `FIREWORKS_API_KEY=` from the
  gitignored `apps/api/.env.local`. The key is sent only as a bearer to the
  probe and to the harness — never printed, never written to any record.
- **After a keyed run** — `pnpm quality:stamp quality/raw/model-evals.json` →
  `pnpm quality:report` → commit the ledger → `pnpm deploy:live` →
  `pnpm quality:verify-deployment`. The `modelEnabledExecution` qualification
  leaves `blocked` only when the six grounded records (configs A–F) exist;
  without a key the ledger records **blocked**, never a fake pass.

## Data-handling honesty

File parsing (tabular, documents, archives, OCR), SQL, compute and image
processing are fully browser-local — bytes never leave the device. Model
inference sends **bounded** context to the connected provider: schema and
aggregate statistics (never sample values — k-anonymity ≥5 rows), and for
document understanding / vision a bounded excerpt or a downscaled image. BYOK
keys travel to the hardened proxy for the calls you start and are never
persisted server-side. Lens voice recognition may use a browser-vendor service
depending on browser. Mortar/gateway capabilities remain env-gated and labeled
remote. The UI labels each surface accurately.

Stage B (model recomposition) runs only with model access (a BYOK key or the
deployment's server-held key, decided by a zero-token `/models` probe); a
keyless build skips it honestly instead of firing a doomed request.
