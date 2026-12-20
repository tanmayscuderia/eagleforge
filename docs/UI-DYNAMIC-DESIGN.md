# UI Charter — the 12 rules (R1)

Derived from the user's inspiration board (tests/UI Inspiration — bento OS,
widget grids, Ryanair flows). Every surface obeys these; agents must not
regress them. Motion rules live at the bottom (Layer 1 system).

> **Look update — 20 Dec 2026.** The visual world is the Final Pack's
> *Premium Workspace Studio* ([DESIGN.md](../apps/web/DESIGN.md)): flat
> hairline panels, radii 10/8/5, Carbon & Copper / Studio Ivory palettes
> (+4 selectable), serif display numerals, joined-cell studio grids, and a
> chat-first copilot with the diagnostics behind a `trace` toggle. The rules
> below still govern hierarchy, placement and motion; where they describe
> the retired bento/glass styling (large radii, tint-filled tiles,
> dark-gradient heroes), the tokens in `apps/web/src/styles.css` win.

## The 12 rules

1. **The grid IS the interface.** Self-contained widget-cards, radius
   22–24px, tinted or dark. Chrome (rail/header/footer) stays minimal —
   target ≤15% of pixels.
2. **One dark anchor per view.** A single inverted card (`.eagle-hero`)
   anchors each screen; siblings stay light or tinted. Contrast through
   inversion, not size alone.
3. **Pastel tint families by function** (`.eagle-tint` + `--card-tint`):
   data=mint · money=peach · AI=lavender · verify=emerald · media=sky ·
   system=slate. Cards carry tint; never gray-on-gray.
4. **Giant tabular numbers + micro-labels.** Metric values are fluid — they
   scale with their TILE (cqw clamps on the card container), landing in the
   20–56px band; labels 10px uppercase `eagle-label`; always `tabular-nums`.
5. **Deltas inline, always colored, right of the value.** `eagle-delta`
   pops (eaglePop) on every change; never a bare number move.
6. **Rings, bars, heatmaps are native vocabulary.** Trust rings sweep
   0→100% staggered (useSweep); bars grow (eagleBarGrow); activity is a
   heatmap.
7. **Icon-chip rows for lists** (`.eagle-row` + `.eagle-row-icon`): hub
   slots, trace nodes, vault sessions, catalog — icon + label + value.
8. **One filled CTA per view.** Build is the only solid button; everything
   else is ghost/chip.
9. **Time is a first-class widget** — activity, run timeline, deploy
   identity are visible surfaces.
10. **Tinted in-card headers with ‹ › chip navigation** where lists exist.
11. **Separate by tint + shadow, never by heavy borders.**
12. **Content-forward.** The model is the star of the show only when it
    acts: compose theater, composed-by receipts, vision bullets.

## Motion (Layer 1 system)

- `eagleIn` staggered entrance (`.eagle-stagger` grid, 45ms/card)
- `useTickUp` count-up on metric values · `useSweep` on rings
- `eagleBarGrow` on chart bars · `eaglePop` on deltas
- batch bar grows live per completed build + shimmer while busy
- trace rail sequences live from the executor status stream
- compose theater: objective → capability chips → '✦ model drafting' →
  components cascade in
- `prefers-reduced-motion` disables all of it

## Tokens (styles.css)

`--tint-data/--tint-money/--tint-ai/--tint-verify/--tint-media/--tint-slate`
+ `.eagle-tint` + `.eagle-row` primitives. Radius 22–24px on cards. The full
token set, cascade contract and primitive vocabulary live in
[apps/web/DESIGN.md](../apps/web/DESIGN.md).

## Cascade architecture + primitives (Dec 19 — shipped, UI rewrite Phase 1)

The design system now enforces itself — violations fail the build
(`src/styles.cascade.test.ts`, UI-ARCH-01..05):

- **Layer order**: tokens (`:root` / `[data-theme='dark']`) → `@theme inline`
  (token→utility bridge: `text-ink`, `bg-navy`, `text-accent`, … re-theme
  automatically) → `@layer base` → `@layer components` → utilities →
  `@layer eagle-context`. Components never beat utilities; **`eagle-context`
  is the only layer allowed above utilities** (hero descendants, workstation
  density, reduced-motion kill switch).
- **No `!important`** outside the base reduced-motion rule. Tailwind v4's
  important modifier is TRAILING (`text-xs!`); leading-bang classes generate
  nothing and are banned by test.
- **`dark:` utilities** follow `[data-theme='dark']` via `@custom-variant`.
- **Primitives** (`src/ui/primitives.tsx`) are the approved chrome vocabulary:
  Card · Chip · Badge · Button · Row · Stat · Ring · Bar · Slider · Table ·
  SegmentedControl (PRIM-01..11). New UI composes these before writing CSS.
- **The frozen DOM/test hooks** are listed in [UI-CONTRACT.md](UI-CONTRACT.md) —
  a hook may only change in the same commit that updates its specs and that
  document.

## Responsive shell + canvas (Dec 19 — shipped, UI rewrite Phases 2–3)

- **Copilot placement**: liquid docks the rail at ≥1280px and shows a
  slide-over (backdrop + `✦ Copilot` FAB + in-panel close) below it;
  **workstation docks at ≥1024px** (the dense pro surface keeps its rail
  earlier — UI-01 asserts this at 1100px); focus hides it.
- **Header**: single row at 390px — compact `＋` / `✦ AI` chips; Theme and
  Kit Library move into the `⋯` menu below md; dev chrome
  (`Connected · …`, build id) is gone.
- **Bento packing**: `grid-flow-row-dense` on the liquid, workstation-main and
  bottom grids backfills holes. Spans are **container-query** based (the
  canvas is a `@container`): every card is full-width on a narrow canvas
  (copilot docked on a tablet, split screen), fractional widths apply only
  when the canvas itself is wide enough (`@md` 448px for 7+ span cards,
  `@lg` 512px for 4–6, `@xl` 576px for 3). Width floors come from the
  component TYPE (`COMPONENT_PLACEMENT` — a table is never narrow), never
  from array position.
- **Tile-fluid numerals**: the shared Card shell is a CSS container
  (`@container`); metric/stattile values use `cqw` clamps — type scales with
  the tile, never clipping (measured at 390 and 768: 0px horizontal
  overflow, hero numeral fits inside its card).


## Workstation flow (Dec 17 — shipped)

- `props.region` (`main|left|right|bottom`) — Workstation mode docks cards into
  regions; Liquid keeps the bento; Focus keeps the hero. Contracts:
  `WORKSPACE_COMPONENT_TYPES` is the one vocabulary (renderer registry,
  validators, prompts and MCP read the same array — DOC-04 pins it).
- `props.linkedTo` `{componentId, keyField}` — selection-driven filter/highlight
  across cards (chart ↔ table, transcript ↔ rows). Selection publishes via
  `dataset.selected` / `ui.selection.changed` on the event bus.
- `comp.buttons` `[{label, actionType, arguments}]` — dispatcher-gated one-click
  card actions (model may propose them in compositions).
- Combined workstation — mixed drops merge into ONE plan + one CAS snapshot
  (`buildCombinedStudio`): audio   video   image   document   sheet nodes in a
  single region-docked spec; CSVs keep their SQL studio (labeled card).
- Copilot — bounded tool loop (`lib/agentLoop.ts`) + event-driven checklist +
  suggested actions; chat contract in `docs/AGENT-INTERFACE.md`.

## Kit Library + embed cards (Dec 19 — shipped)

- **`kittool` card** (30th component) — an EagleKit tool embedded IN the card:
  the iframe is the real tool page (same-origin), phases are `running →
  done | failed` and failures are coded-first and honest (`E_KIT_ABSENT`
  without the deployed app export, `E_KIT_UNKNOWN` off-allowlist, `E_KIT_TIMEOUT`
  on a silent page). Outputs land inline: text, readout, file chips
  (download + **→ workspace**, which routes the file through local ingestion —
  magic-byte detection, studio routing — making tool output a first-class,
  plan-bindable session file).
- **Kit Library panel** (header chip `◈ Kit Library`) — the human counterpart
  of `list_capabilities`: the 845-tool universe becomes browsable. Tinted
  in-card header (rule 10), search box, category chip scroller, icon-chip rows
  (rule 7: glyph + title + one-line description) with honest badges —
  `runs now` (headless) vs `embed` / `embed · no app` + an availability dot
  for the deployed app export. Row action **+ card** adds a `kittool` card
  through the ONE dispatcher (`component.add`) — the exact road the agent
  uses (KIT-EMB-02); no side door.

## Business recipes (Dec 20 — shipped)

- **Home → Business recipes** gallery — 60 launches in 12 families as
  icon-chip rows (rule 7) under tinted in-card headers (rule 10). Each row
  carries a readiness chip that is **derived** at render time from the live
  registry + the workspace's real inputs: `Runs now` · `Guided` ·
  `Guided — columns missing` (the columns are named) · `Needs a table` /
  `Needs a document` / `Needs audio/video` / `Needs an image` (or two,
  joined) · `Needs input` · `Preview only`. Never a claim read off the
  descriptor.
- **Launch sheet** — three explicit choices, one filled CTA (rule 8):
  *Use what is here* · *Try with sample data* (only offered when no real
  table is loaded; the workspace is then labeled `sample data — synthetic`) ·
  *Browse files…* (the drop's new workspace keeps the recipe). A recipe never
  replaces a real dataset.
- **Canvas banner** — the active recipe, its guided steps, what verification
  means and its follow-up intents; a follow-up opens the copilot as an intent
  with the recipe in its brief. A native build (plain drop, template
  launcher) leaves the recipe context — no stale banner.
- The frozen hooks for these surfaces are in [UI-CONTRACT.md](UI-CONTRACT.md);
  evidence RECIPE-E2E-001/002, RECIPE-UNIT-01…05 —
  [BUSINESS-RECIPES.md](BUSINESS-RECIPES.md).
