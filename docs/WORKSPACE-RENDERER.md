# Workspace Renderer — eagle.workspace.v1 (18 components)

The model emits declarative component specs; the renderer maps them through a
registry. Generated JavaScript never executes in the app. Every workspace
carries a VERIFIED / PROVISIONAL / CONSTRAINT-FAILED badge from real validator
outcomes.

## Component registry (all live)

| Group | Components |
|---|---|
| Metrics | `metric` (tick-up animation, tabular numerals, dark-on-well contrast) |
| Inputs | `slider` (Apple-style range, mono readout), `select` |
| Data | `table` (mono cells, micro headers), `barchart` (SVG, mono values), `line` (SVG polyline), `pie` (donut + legend) |
| Verification | `rulecheck` — three-state: SATISFIED / BELOW TARGET / **UNKNOWN (missing bindings never pass)** |
| Documents | `searchinput`, `evidence` (score + source citations) |
| Media | `waveform` (peak envelope), `audio` (player for transform output), `videoinspector` (thumbnail strip + metadata) |
| Workflow | `dagview` (live node statuses), `export`, `badge`, `text`, `card`, `list` |

`list` renders repeatable item cards (A2UI-style generative feeds) bound to
array outputs.

## Binding + behavior rules

- Bindings resolve against the **committed snapshot** (`node.<id>.output.*`)
  and user inputs — never partial outputs.
- Ordinary interactions recompute locally; only affected DAG nodes re-run.
- Missing/NaN bindings render UNKNOWN, never a false pass (audit P0 fix).
- Components dock with spring-stagger on build (the authored Build moment);
  metrics tick up to real computed values (reduced-motion aware).
- `revision` gates stale patches.
