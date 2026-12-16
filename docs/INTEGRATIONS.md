# Integrations — inventory (blueprint §3)

Status: ✅ wired · 🟡 scaffolded (env/credentials pending) · ⬜ planned

| Ecosystem asset | Pre-existing role | Integration | Status |
|---|---|---|---|
| **Eagle engine (LayerClaw)** | capability fleet: Mortar docs, Perspective, z3, OR-Tools, search (MCP over `eagle-gateway`) | `apps/api` `/eagle/*` proxy with server-held bearer; registry `mcp` execution target | 🟡 proxy live; gateway env pending (`EAGLE_GATEWAY_URL`, `EAGLE_TOKEN`) |
| **Mortar** (python, private) | 14 document capabilities (OCR/extract/diff/edit) | via engine gateway (above) | 🟡 |
| **Perspective** | in-engine visualization contract `eagle.perspective.visualize.v1` | same remote path; npm viewer component ⬜ | 🟡 |
| **EagleKit (OpenJellyKit fork, MIT)** | 800+ offline browser tools; per-tool `meta.ts`/`logic.ts` contracts | image compression capability (canvas/WebP); universal ingestion adopts the same engine libs (fflate, SheetJS directory dep, js-yaml, smol-toml, fast-xml-parser) + its file-type-detection pattern — see docs/SUPPORTED-FORMATS.md; direct `logic.ts` imports ⬜ | ✅ (libs) / 🟡 (engines) |
| **DuckDB-WASM** (Apache-2.0, npm) | in-browser SQL engine | `eagle.data.sql.v1` — read-only SELECT over content-hash datasets | ✅ |
| **Fireworks Nexus/API** | open-weight inference + routing (`auto`, GLM, DeepSeek) | `intelligence-router` + hardened `apps/api` proxy + allowlists + BYOK headers | ✅ (key pending) |
| **Supabase (self-hosted, VPS)** | auth/DB/storage | optional cloud tier — the local-first app runs without it | ⬜ optional |
| **Qdrant (self-hosted, VPS)** | vector search for RAG (`eagle.search.*`) | via engine gateway | 🟡 |
| **Ingestion libraries** | fflate (MIT) · SheetJS 0.20 vendored dir (Apache-2.0) · js-yaml / smol-toml / fast-xml-parser (MIT) · read-excel-file (MIT) · mammoth (BSD-2) · pdfjs-dist (Apache-2.0) · hyparquet (MIT) · @kenjiuno/msgreader (MIT) · tesseract.js + eng model (Apache-2.0, self-hosted assets) | universal local ingestion — docs/SUPPORTED-FORMATS.md | ✅ |

| **GitHub Actions Quality Ledger** | runner-produced evidence per commit (unit/browser/smoke/perf/coverage) | `quality/latest.json` + README status block; bot commits `[skip ci]` | ✅ |

## Rules (blueprint §3)

- Reuse existing implementations; adapters when contracts differ; never
  duplicate engines.
- Browser-compatible capabilities stay in the browser; heavy CPU goes to
  workers; credentials stay server-side.
- Every integration lists: package, version, exported API, environments,
  deps, schemas, security requirements, tests, license — this file is that
  inventory (expand per-adapter as each lands).

## License notes

EagleKit: MIT. DuckDB-WASM: MIT. Perspective: Apache-2.0. Mortar and the
Eagle engine are private (used as services, not redistributed).
