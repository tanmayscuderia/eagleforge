# Supported formats — universal local ingestion

Everything below is parsed **in the browser, deterministically, with nothing
uploaded**. Detection is magic-byte based first (extensions are a fallback —
folder drops often carry empty MIME types).

## Tabular → Analytics Studio (DuckDB SQL over `data_<hash>` tables)

| Format | Engine | Notes |
|---|---|---|
| CSV / TSV | built-in RFC-4180 parser | quoted cells, blank-aware numeric typing |
| XLSX | read-excel-file (MIT) | first sheet, typed cells |
| XLS (legacy BIFF) / ODS | SheetJS 0.20 (vendored tarball, Apache-2.0) | first sheet |
| JSON | built-in | arrays of objects, whole objects (flattened ≤3 levels), scalar arrays |
| NDJSON / JSONL | built-in | one JSON doc per line |
| YAML | js-yaml (MIT) | via the JSON row pipeline |
| TOML | smol-toml (MIT) | via the JSON row pipeline |
| XML | fast-xml-parser (MIT) | widest repeating element becomes the table |
| Parquet | hyparquet (MIT) | first row group → rows |

## Documents → Document Studio (+ SQL-searchable pages table)

| Format | Engine | Notes |
|---|---|---|
| PDF | pdf.js (Apache-2.0, lazy worker) | per-page text; scanned pages (empty text layer) → **local OCR** via tesseract.js (eng model, ≤10 pages, labeled `[ocr]`) |
| DOCX | mammoth (BSD-2) | blocks as pages |
| PPTX | fflate + OOXML text runs | one page per slide, slide order |
| ODT | fflate + ODF XML | paragraphs chunked 30/page |
| EPUB | fflate + OPF spine | chapters as pages |
| RTF | built-in control-word stripper | `\'hh` hex escapes decoded |
| HTML / MD / TXT | built-in | tag stripping / paragraph blocks |
| EML | built-in | headers + first text/plain part (QP-decoded); base64 bodies noted |
| MSG (Outlook) | @kenjiuno/msgreader (MIT) | subject/sender/recipients + body |
| ICS | built-in | one page per event (≤50) |
| VCF | built-in | one page per contact (≤100) |
| IPYNB | built-in | markdown/code cells (outputs summarized) |

## Archives → unpacked and re-routed

| Format | Engine | Caps |
|---|---|---|
| ZIP | fflate | ≤50 MB, ≤200 entries, depth ≤2 |
| GZ | fflate | ≤50 MB, single file |

## Media

| Kind | Pipeline |
|---|---|
| Audio (mp3/wav/m4a/ogg/flac/aac) | Audio Studio — WebAudio waveform + trim, local |
| Video (mp4/webm/mov/mkv/avi) | Video Inspector — seek-and-draw thumbnails, local |
| Images (png/jpg/webp/gif) | Image Studio — canvas compress to WebP, local |
| Image OCR | 🟠 later (drop a scanned PDF today) |

## Honestly unsupported (with a clear message, never a crash)

Executables (MZ/ELF), CFB containers other than `.msg` (legacy `.doc`/`.ppt`), disk images, DRM'd files.
These are the formats the (optional, gateway-backed) **Mortar** service could
handle later — see INTEGRATIONS.md. The app stays fully functional without it.

## Golden fixtures

`fixtures/generated/` (committed, synthetic Eagle Industries dataset) encodes
the same data across CSV/TSV/JSON/NDJSON/YAML/TOML/XML/XLSX/XLS/ODS/PDF/DOCX/
PPTX + a 5s WAV + a 10s WebM — cross-format equivalence is unit-enforced
(`formats.golden.test.ts`: revenue 420000 · cost 252000 · profit 168000 ·
margin 40% · units 500). Malformed inputs live in `fixtures/malformed/`.
Regenerate with `pnpm quality:fixtures`.

## Caps & safety

Per-kind byte caps (tables 25 MB, documents 60 MB, archives 50 MB), archive
entry/depth caps, every parser behind try/catch → honest toast, heavy engines
are lazy chunks (the main bundle stays at ~500 KB).
