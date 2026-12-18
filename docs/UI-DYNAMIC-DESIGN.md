# UI Charter — the 12 rules (R1)

Derived from the user's inspiration board (tests/UI Inspiration — bento OS,
widget grids, Ryanair flows). Every surface obeys these; agents must not
regress them. Motion rules live at the bottom (Layer 1 system).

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
4. **Giant tabular numbers + micro-labels.** Metric values 36–48px
   (`eagle-mono`, tracking-tight); labels 10px uppercase `eagle-label`.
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
+ `.eagle-tint` + `.eagle-row` primitives. Radius 22–24px on cards.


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
