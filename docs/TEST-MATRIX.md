# Test matrix — capabilities × dimensions

Dimensions: **U** unit · **I** integration (in-app capability execution) · **B** browser E2E · **P** persistence · **S** security · **Perf** performance.
Legend: ✅ verified · ⛔ blocked · 🔜 planned · ➖ n/a

| Capability | U | I | B | P | S | Perf |
|---|---|---|---|---|---|---|
| CSV/TSV import (eagle.data.import.v1) | ✅ | ✅ | ✅ | ✅ | ✅ | 🔜 |
| Table import XLSX/XLS/JSON/NDJSON/YAML/TOML/XML (import_table.v1) | ✅ | ✅ | ✅ | ✅ | ✅ | 🔜 |
| Document extraction PDF/DOCX/PPTX/ODT/EPUB/RTF/TXT/EML/ICS/VCF/IPYNB (document.extract.v1) | ✅ | ✅ | ✅ | ✅ | ➖ | 🔜 |
| Scanned-PDF OCR (tesseract, local) | ➖ | ✅ | ✅ | ✅ | ➖ | 🔜 |
| Parquet (hyparquet) | ✅ | ✅ | ✅ | ➖ | ➖ | 🔜 |
| SQL engine (eagle.data.sql.v1, DuckDB) | ➖ | ✅ | ✅ | ✅ | ✅ | 🔜 |
| Compute + aggregate (pricing graph) | ➖ | ✅ | ✅ | ✅ | ➖ | 🔜 |
| Table create/list (CTAS + catalog) | ➖ | ✅ | ✅ | ➖ | ✅ | ➖ |
| Audio analyze + trim (JellyKit) | ✅ | ✅ | ✅ | ➖ | ➖ | 🔜 |
| Video inspect (JellyKit) | ➖ | ✅ | ✅ | ➖ | ➖ | 🔜 |
| Image compress (JellyKit) | ➖ | ➖ | 🔜 | ➖ | ➖ | 🔜 |
| Search (eagle.search.v1 via gateway) | ➖ | ⛔ | ⛔ | ➖ | ➖ | ➖ |
| Dynamic UI (bento prominence/hero/collapse/deltas) | ➖ | ➖ | ✅ | 🔜 | ➖ | ✅ |
| Trust rings (verification badge) | ➖ | ✅ | ✅ | ✅ | ➖ | ➖ |
| Session restore (memory L1/L2) | ➖ | ✅ | ✅ | ✅ | ➖ | 🔜 |
| Voice intents (deterministic + stubbed-SR journey) | ✅ | ➖ | ✅ | ➖ | 🔜 | ➖ |
| Vision describe (glm-5.4, image ingest) | ➖ | ✅ (opt-in LLM tier) | ✅ (opt-in LLM tier) | ➖ | ✅ (client-side downscale only) | ➖ |
| PII canary (identity values never in model requests) | ➖ | ➖ | ✅ | ➖ | ✅ | ➖ |
| Prompt injection (file content treated as data) | ➖ | ➖ | ✅ | ➖ | ✅ | ➖ |
| DAG kernel (CAS/execution snapshot) | ✅ | ✅ | ✅ | ✅ | ➖ | 🔜 |
| Model access hub (BYOK slots · catalog · pin/auto) | ✅ | ✅ | ✅ | ➖ | ✅ | ➖ |
| Computer use | ➖ | ➖ | ➖ | ➖ | ➖ | ➖ |

The live machine-readable version: [quality/coverage-matrix.json](../quality/coverage-matrix.json).
