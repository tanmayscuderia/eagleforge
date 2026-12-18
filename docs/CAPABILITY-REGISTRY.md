# Capability Registry

16 registered capabilities: lazy `execute`, JSON input/output schemas, artifact
compatibility, effects, timeouts, optional independent validators. Format
detection is magic-byte based (lib/detect.ts) — extensions are a fallback.
Full ingestion matrix: [SUPPORTED-FORMATS.md](SUPPORTED-FORMATS.md).
Verification per capability: [../quality/coverage-matrix.json](../quality/coverage-matrix.json).

## Local — data (browser)

| Id | What it does |
|---|---|
| `eagle.data.import.v1` | CSV/TSV → typed table + column profile (duplicate headers normalized deterministically) |
| `eagle.data.import_table.v1` | XLSX / legacy XLS / ODS / JSON / NDJSON / YAML / TOML / XML → typed table + CSV (SheetJS, js-yaml, smol-toml, fast-xml-parser) |
| `eagle.data.aggregate.v1` | group + sum/avg/min/max/count |
| `eagle.data.compute.v1` | numeric ops incl. `discMul` (discount-adjusted multiply) |
| `eagle.data.sql.v1` | **DuckDB-WASM**: read-only SELECT/WITH over table `t`; query mutex serializes overlapping runs (cross-dataset alias contamination fixed, ISOLATION-E2E-001); write/DDL refused (`E_SQL_READONLY`) |
| `eagle.data.table.create.v1` | controlled `CREATE TABLE … AS SELECT` (workspace tables, joins) |
| `eagle.data.tables.list.v1` | catalog of registered datasets + derived tables |

## Local — documents (browser)

| Id | What it does |
|---|---|
| `eagle.document.extract.v1` v0.2 | per-page text + word/char stats from **PDF** (pdf.js), **DOCX** (mammoth), **PPTX** (slide order), **ODT**, **EPUB** (spine walk), **RTF**, **HTML**, **Markdown**, **TXT**, **EML**, **ICS**, **VCF**, **IPYNB** — fully local; scanned PDFs (no text layer) fall back to **local OCR** (tesseract.js, ≤10 pages, labeled `[ocr]`) |
| `eagle.data.import_xlsx.v1` | superseded by import_table.v1 (kept registered for compatibility) |

## Local — media (browser, JellyKit-style)

| Id | What it does |
|---|---|
| `jellykit.image.compress.v1` | canvas re-encode → WebP, bytes never leave device |
| `jellykit.audio.trim.v1` | WebAudio trim + gain + linear fade → 16-bit WAV |
| `jellykit.audio.analyze.v1` | duration/channels/sample-rate + 200-bucket peak envelope |
| `eagle.media.video.inspect.v1` | seek-and-draw thumbnail strip + metadata |
| `eagle.search.query.v1` | semantic search over indexed documents — executes via apps/api → Eagle gateway (env-gated, honestly `E_UNAVAILABLE`) |

## EagleKit JIT vocabulary (all 845 registered)

The full EagleKit catalog registers at idle via `lib/jellykit/jit.ts`
(build-time allowlist — never model URLs):

| Tier | Count | How it runs |
|---|---|---|
| `headless` | 67 | host bundles under `/jellykit/hosts` — `calculate(input)`, `convert(text\|file, options)`, `run(text, options)` contracts execute directly through `run_capability` |
| `embed-only` | 778 | `jellykit.embed.run.v1 {toolId}` mounts the real EagleKit tool page same-origin (`/jellykit/app/…`, built by `scripts/build-jellykit-app.mjs`); honest `E_KIT_EMBED` on a bare execute, `E_KIT_ABSENT` without the deployed export |

## Remote (Eagle engine gateway — env-gated, honestly `E_UNAVAILABLE` without env)

| Id | What it does |
|---|---|
| `eagle.documents.extract.v1` | Mortar document extraction (optional escalation for legacy formats) |
| `eagle.perspective.visualize.v1` | Perspective visualization |
| `eagle.verify.satisfiability.v1` | z3 SAT/UNSAT verification |

## Invocation contract

1. **Detection first** — dropped files are classified by magic bytes; parsers
   are dispatched by kind, never by client-supplied MIME.
2. Input schema check → `E_BAD_INPUT` on violation.
3. `execute()` with `ExecutionContext` (workspace/session/run/node ids,
   AbortSignal, credentials — **never logged**).
4. Output schema check + capability validator → failed validation fails the
   node (bounded retry first).
5. Media/search capabilities never cache across distinct files; SQL datasets
   register per content-hash (`data_<hash>.csv`) and queries run through a
   mutex so the shared `t` alias can never leak across datasets.
6. Heavy engines (pdf.js worker, mammoth, tesseract assets) load lazily —
   the main bundle stays constant.

## Retrieval

`retrieve(objective, {acceptsArtifact, producesArtifact, limit})` filters by
artifact compatibility and ranks lexically (length-weighted + tag boosts).
Roadmap: semantic scoring + historical-success weights, tuned by Eagle Lab
(see [EVALS.md](EVALS.md)).
