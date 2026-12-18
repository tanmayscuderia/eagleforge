# Workspace Renderer — eagle.workspace.v1 (30 components)

The model emits declarative component specs; the renderer maps them through a
registry. Generated JavaScript never executes in the app. Every workspace
carries a VERIFIED / PROVISIONAL / CONSTRAINT-FAILED badge from real validator
outcomes.

## Component registry (all 30 registered)

| Group | Components |
|---|---|
| Verification | `trustgauge` — four SVG rings (execution · business · validators · cache) computed from the committed snapshot; shows 0% honestly when a constraint fails |
| Metrics | `metric` (tick-up animation, tabular numerals, **delta chips** vs the previous committed snapshot, prominence hero/compact) |
| Inputs | `slider` (Apple-style range, mono readout), `select` |
| Data | `table` (mono cells, null → '—'), `barchart` (SVG, mono values), `line` (SVG polyline), `pie` (donut + legend) |
| Rules | `rulecheck` — SATISFIED / FAIL with state-tinted card + PASS/FAIL chip; **UNKNOWN (missing bindings never pass)** |
| Documents | `searchinput`, `evidence` (score + source citations) |
| Media | `waveform` (peak envelope), `audio` (player for transform output), `videoinspector` (thumbnail strip + metadata), `image` (preview + caption) |
| Workflow | `dagview` (live node statuses), `export` (gated by verification), `badge`, `text`, `card`, `list` |
| Editorial | `quote` (display-serif takeaway), `timeline` (run history rail), `progress` (target-vs-actual) |
| Derived data | `stattile` (hero number + sparkline), `heatmap` (activity grid) |
| Media derived | `spectrogram` (FFT heatmap), `medialist` (thumbnail grid) |
| Analysis | `perspective` (drag-dimension pivot over raw rows, WASM) |
| EagleKit | `kittool` — an EagleKit tool page embedded in the card: runs same-origin over the bridge (visible while running), outputs land inline (text/files/readout); honest `E_KIT_ABSENT` card failure without the deployed app export; tool resolves only through the build-time allowlist, never a model-supplied URL |

## Bento Card shell (dynamic UI)

Every data card renders through one shell (docs/UI-DYNAMIC-DESIGN.md):

- **prominence**: `hero` (dark gradient, 4xl type — the headline number/chart),
  `default`, `compact` (single-row chip). Set in the spec; the planner or the
  user chooses the hierarchy.
- **collapse chevron**: hides the body, keeps the header — a manual override
  (progressive disclosure), session-scoped.
- **tone**: state-tinted panels (rulecheck ok/danger) — never decorative color.

## Binding + behavior rules

- Bindings resolve against the **committed snapshot** (`node.<id>.output.*`)
  and user inputs — never partial outputs.
- **Delta chips** compare the current value with the same binding in the
  previous committed snapshot (green ↑ / red ↓, polarity-neutral direction).
- Ordinary interactions recompute locally; only affected DAG nodes re-run.
- Missing/NaN bindings render UNKNOWN, never a false pass (audit P0 fix).
- Components dock with spring-stagger on build; metrics tick up to real
  computed values (reduced-motion aware).
- `revision` gates stale patches.

## Theming

Text uses token utilities (`text-ink`, `text-ink-2`, `text-muted`) over
`[data-theme]` variable sets — the auto/dark/light theme cycle (header chip)
keeps every surface readable. Hero cards force their own white-on-dark palette.
