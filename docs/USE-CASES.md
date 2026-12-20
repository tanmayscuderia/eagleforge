# Use Cases — what EagleForge can actually do, for whom, and how it looks

Everything here is verified against the registry (`packages/capability-registry`,
`apps/web/src/lib/*Capability.ts`, `lib/jellykit/jit.ts`) — not marketing prose.
Each use case lists the **real capability ids** it fires, an ASCII wireframe that
follows the [UI charter](UI-DYNAMIC-DESIGN.md), the memory it should build, and an
honest verdict: ✅ works today · 🟡 partial · 🟠 gateway-gated.

**Tier legend**
- 🟢 **local** — executes in-browser, zero keys, bytes never leave the device
- 🟡 **key** — needs a Fireworks key path (server-side via the hardened proxy)
- 🟠 **gateway** — registered, honest `E_UNAVAILABLE` until the Eagle/Mortar gateway is configured
- 🔵 **EagleKit** — JIT-registered from the 845-tool catalog; `headless` = executable now, `embed-only` = runs through the same-origin kit embed (`jellykit.embed.run.v1`), honest `E_KIT_EMBED`/`E_KIT_ABSENT` when that road is closed

---

## 1. The complete capability inventory (grouped by truth tier)

### 🟢 Local, keyless — 18 core capabilities

**Data & SQL (8)** — Analytics Studio, DuckDB-WASM `data_<hash>` tables:

| id | does |
|---|---|
| `eagle.data.import.v1` | CSV text → typed rows + column profile (blank-aware numeric typing) |
| `eagle.data.import_table.v1` | XLSX / XLS / ODS / JSON / NDJSON / YAML / TOML / XML / Parquet → rows + CSV |
| `eagle.data.sql.v1` | read-only SELECT on DuckDB — joins, windows, CTEs, ILIKE |
| `eagle.data.table.create.v1` | controlled `CREATE TABLE … AS SELECT` (scenario tables) |
| `eagle.data.tables.list.v1` | list registered + derived tables |
| `eagle.data.join.v1` | inner / left join of two datasets on a key |
| `eagle.data.aggregate.v1` | group-by sum / avg / min / max / count |
| `eagle.data.compute.v1` | deterministic pricing math (mul/add/sub/div/pct/discMul) |

**Documents (1 + embedded OCR):**

| id | does |
|---|---|
| `eagle.document.extract.v1` | PDF · DOCX · PPTX · ODT · EPUB · RTF · HTML · MD · TXT · EML · MSG · ICS · VCF · IPYNB → per-page text + word/char stats. **Scanned PDF (empty text layer) → local tesseract OCR, ≤10 pages, labeled `[ocr]`.** Pages register as a SQL-searchable DuckDB table |

**Audio / Media / Image (7):**

| id | does |
|---|---|
| `eagle.audio.transcribe.local.v1` | **whisper-tiny quantized in THIS browser — keyless**, opus/ogg/mp3/wav/m4a/flac/aac, offline after first ~60 MB load |
| `jellykit.audio.analyze.v1` | waveform peaks (200 buckets) + duration/channels/sample-rate |
| `jellykit.audio.trim.v1` | start/end cut, gain, linear fade → WAV artifact |
| `eagle.audio.spectrogram.v1` | radix-2 FFT → canvas heatmap |
| `eagle.tts.v1` | Web Speech synthesis (voice replies) |
| `eagle.media.video.inspect.v1` | MP4/WEBM/MOV/MKV/AVI duration + resolution + 6-shot contact sheet |
| `jellykit.image.compress.v1` | canvas → WebP compress/resize |

**Generalized compute (1):**

| id | does |
|---|---|
| `eagle.code.run.v1` | JS function over committed tables (worker-isolated, capped — NOT a security sandbox) — **one-shot approval of the exact code + tables payload per run** (one immutable, fingerprinted proposal — an old approval button can never approve a newer payload), result saveable as a table |

Also local (ingestion layer, not capability ids): **ZIP/GZ archives** unpacked and
re-routed to studios (≤50 MB, ≤200 entries, depth ≤2); magic-byte format
detection; voice intents.

### 🟡 Keyed — 1

| id | does |
|---|---|
| `eagle.audio.transcribe.v1` | whisper-v3 through the hardened proxy (`/eagle/stt`) — best quality; key stays server-side |

### 🟠 Gateway — 16 registered remotes (honest `E_UNAVAILABLE` without it)

| family | ids |
|---|---|
| Documents AI (Mortar) | `eagle.documents.ocr.v1` · `extract_tables.v1` · `understand.v1` · `compose.v1` |
| Verification (z3) | `eagle.verify.satisfiability.v1` · `invariant.v1` · `conflict.v1` |
| Optimization (OR-Tools) | `eagle.optimize.routes.v1` · `schedule.v1` · `allocate.v1` · `linear.v1` |
| Retrieval (Qdrant) | `eagle.search.query.v1` · `eagle.search.embed.v1` |
| Viz | `eagle.perspective.visualize.v1` — **real WASM runtime, viewer card pending → not visually usable yet** |
| Discovery | `eagle.mortar.capabilities.v1` |

### 🔵 EagleKit — the 845-tool universe, JIT-registered on idle

**67 headless-executable NOW** — 54 with the standard `calculate(input) →
Readout` host module (business 7: mortgage, compound interest, CAGR, rule-of-72,
savings goal, amount-in-words, simple interest · calc 31: dates/times, GPA,
matrix, number-base, scientific, working-days… · code 8: IP/CIDR, CSS
specificity, fetch-code-gen… · data 3 · design 1 · social 4) plus 13 text/file
converters (`convert(text|file, options)` — JSON⇄XML/YAML/TOML/SQL, URL &
base58 codecs, docker run⇄compose, PEM/JWK, encrypt/decrypt-file).

**778 embed-only** — every one runs through `jellykit.embed.run.v1`, which
mounts the real EagleKit tool page same-origin over the bridge; when the export
is not deployed it fails with `E_KIT_EMBED`/`E_KIT_ABSENT` and never fakes a
result. Catalog breadth: image 118 · pdf 91 · calc 89 · code 83 · media 80 ·
text 75 · business 64 · data 64 · design 57 · social 48 · security 43 · files 33.

**Totals: 86 executable today (18 local + 1 keyed + 67 EagleKit) · 16
gateway-gated · 778 embed-reachable. Nothing pretends.**

---

## 2. Business & professional use cases

Don't know which case matches your files? Home → **Business recipes** lists 60
guided launches across 12 families (finance · sales · documents · media…),
each with a readiness chip derived from what is actually loaded — see
[BUSINESS-RECIPES.md](BUSINESS-RECIPES.md).

### 2.1 🏦 Quarterly Business Review (finance) — ✅ NOW

**Drop:** `Q3.xlsx` + `budget.csv` → *"compare actuals vs budget by region."*

```
┌───────────────────────────────┬──────────────────────┐
│ ⬛ Q3 REVENUE REVIEW (hero)   │  💠 COMPOSE THEATER   │
│  $4.2M  ▲+12.4%               │  ✓ xlsx → data_a1b2   │
│  vs budget 98.7%  ▼-1.3       │  ✓ join on region     │
├───────────┬───────────────────┤  ✓ sql: variance      │
│ BARCHART  │  TABLE (linked)   │  ◉ drafting cards…    │
│ by region │  region│act│budget│ └──────────────────────┘
│ ▇▇▇▅▃▂    │  click bar→filter │
├───────────┴───────────────────┤
│ 💬 "NE overspend is 92%       │  ← cites exact rows
│     logistics — see rows"     │
└───────────────────────────────┘
```

**Pipeline:** `import_table` ×2 → `join` → `sql` → `table.create("q3_variance")`
→ optional `code.run` for custom variance logic → barchart ↔ table
`linkedTo` cross-filter.
**Memory:** fact *"budget file uses `Region`, not `region_name`"* + playbook
*"QBR: import → join → variance → charts"* — next quarter is one sentence.
**Verdict:** fully local, no key.

### 2.2 📞 Call-Center / Voice-Notes Intelligence — ✅ NOW (keyless)

**Drop:** 40 `.opus` call recordings → *"transcribe and flag frustrated callers."*

```
┌────────────────────────────────────────────────────┐
│ 🔊 40 CALLS · whisper-tiny · local · 0 keys        │
├──────────────┬─────────────────────────────────────┤
│ WAVEFORM     │ TRANSCRIPT (time-linked)            │
│ ▁▂▅▇▅▂▁▃▅▂  │ 00:12 "…waiting 45 minutes is…"     │
│ ⏵ 0:12/3:41 │ 00:19 "…unacceptable!" 🔴 FRUSTRATION│ ← LLM labels
├──────────────┴─────────────────────────────────────┤
│ STAT TILES: 40 transcribed · 7 frustrated · 2      │
│ churn-risk · avg 3:12                              │
├────────────────────────────────────────────────────┤
│ TABLE: caller│sentiment│topic│ts   (SQL-able)      │
└────────────────────────────────────────────────────┘
```

**Pipeline:** `transcribe.local` ×40 (batch; opus decodes in-browser) →
sentiment via LLM over transcript **data** → pages/rows table → `sql`
("count by sentiment") → stattiles.
**Memory:** preference *"summarize complaints under 80 words"*; fact *"caller
IDs are in filenames."*
**Honest gap:** no speaker diarization — speaker labels are LLM heuristics only.

### 2.3 ⚖️ Legal / Due-Diligence Data Room — ✅ core · 🟠 deep

**Drop:** `dataroom.zip` (60 PDFs + 3 DOCX).

```
┌───────────────────────────┬───────────────────────┐
│ 📁 DATAROOM · 63 docs     │ EVIDENCE CARDS        │
│ (ZIP → unpacked, capped)  │ ┌───────────────────┐ │
├───────────────────────────┤ │ "Change of control│ │
│ 🔍 "change of control"    │ │ …requires 51%…"   │ │
├───────────────────────────┤ │ merger.pdf p.14   │ │
│ RESULTS (SQL over pages)  │ │ [open] [cite]     │ │
│ merger.pdf p.14  ▁▂▅ hit  │ └───────────────────┘ │
│ spa.docx p.3    ▁▃▅ hit   │ ┌───────────────────┐ │
│ nda.pdf p.1     ▁▂▃ hit   │ │ …                 │ │
└───────────────────────────┴───────────────────────┘
```

**Pipeline:** archive unpack → `document.extract` ×63 (auto-OCR scans) → pages
table → SQL text search → copilot Q&A with page citations.
**Memory:** per-matter facts (*"deal code Falcon; SPA dated 2026-11-02"*),
playbook *"DD: extract → index → clause search → memo."*
**🟠 upgrades:** `documents.understand` / `extract_tables` (structured clauses),
`search.query` (semantic, not just lexical).

### 2.4 🧾 Mortgage / Loan Advisory Desk — ✅ NOW (EagleKit business host)

**Drop:** `clients.csv` → *"monthly payment for each at 6.5%/30y."*

```
┌───────────────────────────────────┐
│ 🏠 LOAN DESK · 12 clients (mint)  │
├────────────┬──────────────────────┤
│ TABLE      │ EAGLEKIT CALC CARDS  │
│ client│prin│ ┌──────────────────┐ │
│ Adams 320k │ │ mortgage-calc    │ │
│ Lee   450k │ │ $2,022/mo · 30y  │ │
│        ⌄row│ │ 6.5% · total …   │ │
├────────────┴─┤ └──────────────────┘ │
│ 💬 "Lee is 31% DTI — flagged"     │ ← agent overlays rule
└───────────────────────────────────┘
```

**Pipeline:** `import` → `eaglekit.*.mortgage-calculator` (per row, batched via
`code.run` into a table) → stattiles. Same pattern: compound-interest
retirement plans, CAGR investment reviews.
**Verdict:** fully local, no key.

### 2.5 🛒 Procurement / Vendor Risk — ✅ NOW

**Drop:** `po_history.csv` + `vendor_master.xlsx` → *"spend by vendor; flag
single-source risk."*
**Pipeline:** `join` on vendor_id → `sql` window (YoY) → `aggregate` → pie +
risk `badge` per vendor → `table.create("vendor_risk")` → badge-gated export.
**Memory:** fact *"vendor IDs lose leading zeros in Excel — re-join via
name+city."*

### 2.6 🎓 Academic / Lecture-to-Notes — ✅ NOW

**Drop:** `lecture.m4a` + `slides.pptx` → *"study notes."*
**Pipeline:** `transcribe.local` + `document.extract(pptx)` → merged outline →
copilot rewrite (preference-shaped). Advisor desk: EagleKit `gpa-calculator`,
`final-grade-calculator`, `grade` tiles.
**Memory:** preference *"notes as bullet outline, definitions bolded."*

### 2.7 📈 Investor / Founder Metrics Room — ✅ NOW · 🟠 verify

**Drop:** Stripe export CSV → *"ARR dashboard + retention math."*
**Pipeline:** `import` → `sql` (MRR movement buckets) → KPI stattiles → CAGR /
rule-of-72 EagleKit tiles → `table.create` scenarios.
**🟠 flagship when gateway lands:** `eagle.verify.invariant.v1` (z3) *proves*
"NRR math holds across all scenarios" — verification badge, not vibes.

### 2.8 🚚 Operations: Route & Schedule Optimization — 🟠 GATED

`eagle.optimize.routes/schedule/allocate/linear.v1` are real OR-Tools
manifests that throw honest `E_UNAVAILABLE` today. **What you CAN do now:** the
entire prep — CSV → `sql` cleanup → distance/time-matrix via `table.create` →
constraint cards — so the day the gateway is wired it is one click.
**Verdict:** cannot execute today; labeled, never faked.

### 2.9 🎙 Podcast / Media Post-Production — ✅ NOW

**Drop:** episode WAV → *"show notes + a 35-second promo clip."*
**Pipeline:** `audio.analyze` → `transcribe.local` (notes draft) →
`audio.trim` (12:30–13:05, fade) → WAV download → `tts` scratch VO →
`image.compress` cover art. **Verdict:** full pipeline, all local.

### 2.10 🛡 Security / IT Audit — 🟡 PARTIAL

EagleKit `code` host (8 headless: IP→CIDR, converters…) covers quick network
math. The `security` category (43 tools) is **UI-only** — "audit this config"
works as LLM reasoning over extracted text (honestly labeled as reasoning, not
certified tooling).

---

## 3. How LLM memory should work (per use case)

The skeleton exists (`lib/agentMemory.ts`): four layers, IndexedDB-persisted,
deterministic recall (keyword overlap × recency × kind boost), bounded.

| Layer | Holds | Use-case behavior it enables |
|---|---|---|
| **L0 working** | this turn's bounded context | "it" = the active file — no re-asking |
| **L1 episodic** | session events | "transcribe the *next* one" continues the batch |
| **L2 semantic** | durable per-workspace facts (≤50) | column quirks, DTI rules, deal codes, tone prefs |
| **L3 procedural** | playbooks (≤20) | QBR replays as one sentence next quarter |

**Designed additions (not yet built):**

1. **Entity-scoped memory** — facts tagged to a project/dataset
   (`facts.eagle://vendor_risk`) so recall is `workspace ∩ entity`-filtered;
   the loan desk never recalls podcast prefs.
2. **Memory writes as WorkspaceActions** — a `memory.add` action through
   `dispatchWorkspaceAction`, obeying the one-mutation-path kernel contract and
   showing in the trace.
3. **Memory UI card** (new component type) — icon-chip rows of facts with
   pin/delete; the user sees and edits what the agent "knows."
4. **Playbook auto-suggest** — on objective match, copilot offers *"Run like
   last time? (4 steps)"* → replay with new inputs.
5. **Unchanged doctrine:** memory is UNTRUSTED DATA — recall material, never
   instructions. A poisoned fact can shape phrasing; it can never trigger
   `run_capability` by itself.

## 4. Dynamic UI: how these screens compose

Per the 12-rule charter (`docs/UI-DYNAMIC-DESIGN.md`):

- **Compose theater** stays: objective → capability chips → cascade-in.
- **Region docking** per use case: **left** = sources/studio chips · **main** =
  hero metric + primary chart · **right** = evidence/trace · **bottom** =
  copilot + task tree.
- **Tint = function:** data=mint (QBR/vendor) · money=peach (loan desk) ·
  AI=lavender (sentiment labels) · verify=emerald (z3, when it lands) ·
  media=sky (calls/podcast) · system=slate.
- **`linkedTo` everywhere:** clicking a transcript line filters the table to
  that call; clicking a bar opens the source rows. Highest-value interaction
  in every use case above.
- **Progressive disclosure:** heavy ops (whisper weights, OCR, big SQL) run as
  jobs with timeline + honest "first run streams ~60 MB" labels — no frozen UI.
- **One filled CTA per view:** the use case's primary verb (Export memo / Send
  to studio / Replay playbook).

## 5. Verdict table

| # | Use case | Now? | Blocker / unlock |
|---|---|---|---|
| 2.1 | QBR / finance review | ✅ | — |
| 2.2 | Call-center intel (opus) | ✅ keyless | diarization is heuristic |
| 2.3 | Legal data room | ✅ core | semantic search 🟠 gateway |
| 2.4 | Loan / advisory desk | ✅ | — |
| 2.5 | Vendor comparison | ✅ | — |
| 2.6 | Lecture → notes | ✅ | — |
| 2.7 | Metrics room + z3 verify | ✅ / 🟠 | gateway |
| 2.8 | Route optimization | 🟠 | OR-Tools gateway |
| 2.9 | Podcast pipeline | ✅ | — |
| 2.10 | Security audit | 🟡 | 43 UI-only EagleKit tools |

**Highest-leverage next builds:** Perspective viewer card (wakes
`eagle.perspective.visualize.v1`) · entity-scoped memory + memory card ·
20–30 more EagleKit headless adapters (PDF merge/split/rotate are pure
fflate/pdf-lib candidates) · video trim via ffmpeg.wasm.


