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
pnpm --filter @eagle/web test                     # 189 unit tests
pnpm test:e2e                                     # 84 browser tests (78 + 6 llm-tier) · nightly live audit via quality-report
pnpm quality:stamp quality/raw/unit-results.json quality/raw/browser-results.json   # bind evidence to the tree key
pnpm eval:models                                    # grounded model eval (blocked honestly without provider access)
```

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
   `127.0.0.1:8787`, healthcheck wget /health.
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
