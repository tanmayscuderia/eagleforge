# UI Contract — frozen hooks (Phase 0 freeze)

**Source of truth:** `e2e/*.spec.mts` — 93 tests across 6 specs (agent 9 ·
recipes 2 · llm 6 · user-journeys 12 · workspace 25 · workstation 40).

**Rule:** a hook listed here may only change in the same commit that updates
the specs using it **and** this document. Anything NOT listed may change
freely during the rewrite. Baselines: `apps/web/design-baseline/`.

## 1. Identity hooks — ids, attributes, classes

| Hook | Refs | Notes |
|---|---|---|
| `#file-input` | 36 | ingestion entry; keep id + file-input semantics |
| `#model-hub`, `#hub-connect`, `#hub-provider`, `#hub-key` | 4–6 | Model Access hub wiring |
| `[data-testid="copilot-thread"]` | 8 | copilot thread container |
| `[data-testid="task-tree"]` | 5 | agent task tree |
| `[data-testid="kit-library"]` | 2 | Kit Library panel |
| `[data-testid="kittool-done"]` / `[data-testid="kittool-failed"]` | 3+7 | kittool honest outcomes |
| `.eagle-batchbar` (+ its buttons) | 5 | batch actions bar |
| `.eagle-delta` | 2 | metric delta chip vs previous snapshot |
| `[data-selected="true"]` | 3 | selected card/segment |
| `div[data-region="main"|"right"|"bottom"]` | 4 | Workstation regions |
| `div[data-mode="liquid"|"focus"|"workstation"]` | 4 | layout modes |
| `input[type=range]` (first) | 15 | pricing discount slider |
| `main`, `aside`, `header`, `footer input`, `table tbody tr` | 1–2 | landmarks |
| `svg[class*="rotate-90"]` | 1 | collapse affordance |
| `img[alt="spectrogram heatmap"]` | 1 | media alt |
| `[data-testid="agent-new-chat"]` | 2 | + New chat — fresh history in the SAME workspace |
| `[data-testid="agent-owner"]` | 1 | chat · workspace · run ids of the current conversation |
| `[data-testid="template-business-recipes"]` | 2 | opens the recipe gallery (Home) |
| `[data-testid="recipe-gallery"]` · `recipe-search` · `recipe-family` · `recipe-list` | 3 | the 60-recipe gallery — search + family filter |
| `[data-testid="recipe-<family.slug>"]` (+ `data-level`) | 4 | one recipe row; `data-level` = DERIVED readiness (`now` · `guided` · `needs-input` · `preview`) |
| `[data-testid="recipe-launch"]` · `recipe-launch-current` · `recipe-launch-sample` · `recipe-launch-browse` · `recipe-launch-detail` | 6 | the launch sheet — what runs, what is guided, what is blocked |
| `[data-testid="recipe-banner"]` · `recipe-steps` · `recipe-followups` · `recipe-sample-note` | 7 | the recipe the current workspace runs under |
| `window.__eagleforge.identity()` | 3 | read-only test affordance: `{workspaceId, sessionId, artifacts, runId, recipeId}` |
| `[data-testid="agent-trace-toggle"]` · `[data-testid="agent-trace"]` | 2 | copilot diagnostics on demand — the conversation leads; the trace (jobs · events · memory · reasoning · execution) is one toggle away |
| | `[data-testid="ai-key-source"]` · header pill `data-key-source` | — | whose key serves (BYOK-E2E-002/003): `byok` → " · your key", `server` → " · server key", `none` → no label (off — add a key). The pill's own text is unchanged (`✦ AI · auto · fireworks`) |
| | `[data-testid="copilot-heading"]`| | `[data-testid="copilot-heading"]` · `[data-testid="agent-thinking"]` | — | Copilot at rest, **Agent** at work (AGENT-E2E-010): the heading text flips while `agentBusy`; `agent-thinking` is the live thinking stream — `data-phase` = `thinking` · `working` · `writing` — carrying the model's REAL reasoning tokens (SSE); answer tokens are withheld, the reply lands whole. `role="status"` + `aria-label="The agent is working"` are unchanged |
| `[data-testid="copilot-resize"]` · `[data-testid="analysis-rail"]` | — | resizable panes: `role="separator"` whose `aria-valuenow` is the size in px; a dragged width/height persists (`eagleforge.copilotW` · `eagleforge.analysisH`). `div[data-region="bottom"]` is now the rail's wrapper — its grid sits one level deeper (text/role lookups are unaffected) |
| `[data-testid="doc-viewer"]` · `doc-viewer-pages` · `doc-page` · `[data-testid="doc-options"]` | — | the document itself on stage — PDF pages rasterized locally, Word as blocks (height persists: `eagleforge.docViewH`) — and the multi-drop options bar: merge the PDFs into one · combine into one workstation · switch |

**Default layout mode is `workstation`** (every studio, every device). A stored
`eagleforge.mode` choice is honoured; a `liquid` stored before the switch is
migrated once (`eagleforge.mode.v2`), and an explicit later choice always sticks.

## 2. Text anchors — exact strings

- **Studio titles:** `Enterprise Pricing Studio` · `Analytics Studio` ·
  `Document Studio`
- **Buttons:** `Try sample data` · `Build workspace` · `Build` (exact) ·
  `Export` · `Restore workspace` · `Lens` · `✦ AI · …` (regex) ·
  `Apply 13.13% discount`
- **Badges/states:** `VERIFIED` (exact) · `CONSTRAINT FAILED` · `⚠ FAIL` ·
  `recomposed ✓` · `screen capture LIVE`
- **Activity/event names:** `dataset.updated` · `model.plan.proposed` ·
  `ui.action.invoked` · `tool.failed`
- **Analytics strings:** `Grouped by` (exact) · `Breakdown` (exact) ·
  `Average Minimum base pay by Role family` · `NYC` · `Discounted revenue`
- **Copilot/task texts:** `query the margin table` · `inspect the snapshot`
- **Home:** copy matching `/get a working app/i`
- **Agent / recipes:** `＋ New chat` · `trace` / `hide trace` · `Needs a table` · `sample data — synthetic` ·
  `approval rejected — a newer code proposal replaced the one this button was shown for; nothing ran`

## 3. Behaviors the specs assert

1. Home shows the working-app promise + `Build workspace`.
2. Sample build < 30 s → studio title → `VERIFIED` badge.
3. Slider to `20` → `CONSTRAINT FAILED` + `⚠ FAIL` + `.eagle-delta`.
4. Reload → Recent-sessions shelf → restore by studio name.
5. CSV/XLSX → Analytics grouped strings; PDF → Document Studio; honest skip
   for unsupported.
6. Workstation: regions/modes switchable; collapse affordance present.
7. Agent: `copilot-thread`, `task-tree`, `flow-checklist` (one status line),
   kittool honest outcomes; kernel event-name texts appear in the copilot's
   trace view (open with `agent-trace-toggle`) and the activity stream (UI-03).
8. Ownership: a workspace switch STOPS the loop; the new chat stays untouched
   and the stopped turn is reported only in its own chat (AGENT-E2E-008).
   Output validation is the truth on every tool path (AGENT-E2E-007); an old
   approval never approves a newer payload (AGENT-E2E-006).
9. Recipes: the gallery derives readiness from real inputs + the registry; a
   launch never replaces a real dataset; the sample is explicit and labeled
   (RECIPE-E2E-001/002).

## 4. Change protocol

Spec diff + implementation diff + this doc, one commit; `pnpm test:e2e`
(E2E_LOCAL=1) green before push. Ledger IDs unchanged
(`quality/test-catalog.json`).
