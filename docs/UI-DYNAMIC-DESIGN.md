# Dynamic UI design — how EagleForge adapts

Design study based on 7 references kept locally in `tests/UI Inspiration/`
(gitignored — third-party shots, not redistributable). Four patterns, three
principles, and how each maps to our implementation.

## Patterns → what we shipped

### 1. Modular bento & card grids
- `prominence` prop on every workspace component: `hero` (dark gradient,
  large type — the discounted-revenue/hero-chart card), `compact` (single-row
  chip), `default`. Specs compose the hierarchy; the planner/model can change
  it per dataset.
- Every card shares one shell: tiny uppercase label + actions + collapse.

### 2. Context-aware & predictive surfaces
- Home greets by time of day; a **Continue** hero restores the last committed
  workspace in one click; **Suggested next** cards (deterministic rules:
  no dataset → sample data; deterministic mode → key note; recent document →
  SQL-search it) with **Apply / Later** — never a silent auto-change.
- Theme follows the system (`auto`), overridable per user.

### 3. Progressive disclosure
- Every card collapses to its header row (chevron) — advanced bodies (DAG,
  receipts, long tables) hide without losing the summary.
- Panels beyond Canvas (Lens/Control/Vault/Lab) stay one rail-click away.

### 4. User-customizable widget systems
- Canvases are spec-composed, so instead of a drag-resize editor we ship
  **lock-friendly overrides**: spans and prominence live in the spec, collapse
  state is per-session, and the theme is user-owned. A full arrange-mode is a
  deliberate non-goal for the buildathon.

## Principles

- **Anchor navigation** — the icon rail + header never move; only the canvas
  reshapes.
- **Smooth spatial transitions** — numbers tick up (rAF easing), cards settle
  (`eagle-settle`), deltas animate in; `prefers-reduced-motion` respected.
- **Clear manual overrides** — Apply/Later on suggestions, collapse per card,
  theme cycle (auto → dark → light), restore-or-remove on every session chip.

## Signature widgets

- **Trust rings** (`trustgauge`): execution · business · validators · cache,
  computed from the committed snapshot — 0% shows honestly when a constraint
  fails.
- **Delta chips**: metric change vs the previous committed snapshot, green ↑ /
  red ↓, hero and compact variants.
- **Activity heatmap**: runs-per-day dot matrix (8 weeks) from saved sessions.
- **Session strip**: horizontal chips with verification dot + restore.

## Theming

`data-theme` on `<html>` switches token sets (`--ink`, `--ink-2`, `--muted`,
`--chip`, glass/well/accent vars). Text uses `.text-ink/.text-ink-2/.text-muted`
utilities instead of hardcoded slate classes so dark mode stays readable.
