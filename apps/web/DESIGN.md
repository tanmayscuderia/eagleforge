# EagleForge — Design System (DESIGN.md)

**Identity:** Premium Workspace Studio — the Final Pack look, adopted 20 Dec
2026 by the owner's decision (the "Warm Editorial Bento" it replaced is
retired). A warm carbon or ivory ground, flat hairline panels, an editorial
serif for titles and numerals, and a copper accent that marks action and the
active edge only. Dark and light are first-class twins driven by
`[data-theme='dark']` (not the OS); six palettes travel with the theme.

Product contract: [PRODUCT.md](./PRODUCT.md) · Frozen DOM hooks:
[docs/UI-CONTRACT.md](../../docs/UI-CONTRACT.md) · Baselines:
[design-baseline/](./design-baseline/) · Approved comp: the Final Pack preview
(`tests/Template Inspiration/EagleForge-Final-Pack/preview.html`, local-only).

**Brand mark.** A serif **E** inside a thin square — `IconBrand`
(`ui/icons.tsx`, `currentColor`, 1.5px stroke like every icon) beside the
letterspaced `EAGLEFORGE` wordmark in the bar; the favicon
(`public/favicon.svg`) sets the same mark on `--navy` with the `--accent`
square and ivory strokes. It uses the palette above — no separate brand colors.

## 1 · The cascade contract (non-negotiable)

`styles.css` declares, in order: **tokens** (`:root`, `[data-theme='dark']`,
the `data-palette` sets) → `@theme inline` (token→utility bridge) →
`@layer base` → `@layer components` → (Tailwind `utilities`) →
`@layer eagle-context`.

- **Components never fight utilities.** Everything `.eagle-*` lives in
  `@layer components`; utilities beat it by design. Guarded by
  `src/styles.cascade.test.ts` (UI-ARCH-*).
- **`eagle-context` is the only layer above utilities**, and only for genuine
  context overrides: hero descendants, workstation density, reduced-motion
  kill switch. No `!important` anywhere (the base reduced-motion rule keeps
  its two, per the industry-standard snippet).
- Tailwind v4: the important modifier is TRAILING (`text-xs!`). Leading-bang
  classes generate nothing — UI-ARCH-05 fails the build if one appears.
- `dark:` utilities work off `[data-theme='dark']` via `@custom-variant`.

## 2 · Tokens

**Palettes.** `:root` carries Studio Ivory (the light default);
`[data-theme='dark']` carries Carbon & Copper (the dark default). Four more
sets from the pack ride on `data-palette`: `midnight`, `racing`, `slate`
(dark-only) and `archive` (light-only). The header select pulls the theme
along when a palette exists in one scheme only; `auto` means "the defaults".
TypeScript-side this is `Palette` / `PALETTE_OPTIONS` in `App.tsx`.

Colors: `--bg` (the page ground — flat, no washes) · `--well` (every panel) ·
`--chip` · `--row-bg` · `--ink/--ink-2/--muted` (text hierarchy) ·
`--navy/--navy-2` (the hero anchor — equals the well in Carbon, a dark block
in Ivory) · `--accent` (copper in dark, umber in light — action and the active
edge) with `--accent-fg` for text on it · `--coral/--ok/--warn/--danger`
(signals: warm in dark, deep in light) · `--hairline` (the one separator) ·
`--chart-primary/secondary/grid/neutral` · the tint families
`--tint-data|money|ai|verify|media|slate|coral` — still addressable, but they
resolve to the well (only `ai` keeps a faint accent wash); `Card tint="…"`
sets `--card-tint`.

`@theme inline` exposes `ink`, `ink-2`, `muted`, `navy`, `accent`, `coral`,
`ok`, `warn`, `danger` as utilities (`text-ink`, `bg-ok/10`,
`border-danger/40`…). Status color in TSX goes through these tokens — never
the Tailwind palette.

Type: Inter Variable for UI (`--font-ui`); a system serif stack led by
Georgia for display titles and numerals (`--font-display`, class
`font-display`; numerals `eagle-num` — lining, tabular, weight 400). Scale:
10px eyebrow / chip meta · 11px label / chip · 12–13px body-UI · 14px body ·
32px studio title · 40px hero headline · 34–60px hero numeral. `.eagle-label`
is the sentence-case panel title (11px / 600 / muted); `.eagle-eyebrow` is the
tracked uppercase kicker. Mono is `.eagle-mono` + `tabular-nums` for figures.

Space & radius: `--r-xl 10 / --r-lg 8 / --r-md 5`; card padding 16 → 20 at
`sm+`, `.eagle-compact` 12/14; the header bar is 56px. **No elevation on
panels** — a 1px `--hairline` separates; `--shadow-card` is `none`, and
`--shadow-float` belongs to the floating composer and popovers alone.
`--hairline` underlines table rows too.

## 3 · Primitives (`src/ui/primitives.tsx`)

The approved chrome vocabulary — new UI composes these before writing CSS:
`Card` (tile, tint/strong/hover — hover answers with an accent edge, never a
lift) · `Chip` (a hairline rectangle) · `Badge` (ok/warn/danger/neutral, fixed
both-theme tokens) · `Button` (primary = accent / ghost = hairline / danger /
coral, sm/md) · `Row` (icon-chip row) · `Stat` (label + serif numeral + honest
delta) · `Ring` (computed trust, 0–100) · `Bar` · `Slider` (live fill) ·
`Table` (semantic, numeric right-align) · `SegmentedControl` (radiogroup;
active = accent ground + `--accent-fg`). Guarded by
`src/ui/primitives.test.tsx` (PRIM-*).

Rules: icons decorative (`aria-hidden`); every control labeled
(`aria-label`/`aria-labelledby`); deltas show direction honestly (▲/▼ with
sign-aware color); rings never lie — they render committed-snapshot values
only.

**The workspace grid** (`workspace/renderer.tsx`, `.eagle-grid`): joined
cells. `gap: 0`, each card's border overlaps its neighbor's by exactly 1px,
and the container clips the outer corners to one radius — a studio reads as a
single hairlined sheet divided into sections, never as floating tiles. Span
floors and regions are still semantic (`COMPONENT_PLACEMENT`): width follows
component TYPE, never array position.

## 4 · Motion

Springs: `--spring cubic-bezier(.2,.8,.2,1)`, ease-out
`cubic-bezier(.22,1,.36,1)`. Entrances: `.eagle-settle` (dock), stagger
`.eagle-stagger` (max 9 slots), `.eagle-bar` grow, `.eagle-delta` pop,
`.eagle-typing` (the copilot's three-dot indicator). One authored moment per
surface; `prefers-reduced-motion` kills all of it (eagle-context).

## 5 · Don'ts

No glass or blur (`.glass*` are legacy aliases of the flat panel) · no shadows
on panels · no tint-filled tiles · no rounded-pill buttons or chips (radius
4–6px) · no raw hex in TSX (use tokens/utilities) · no Tailwind palette colors
for status (`text-emerald-600` → `text-ok`) · no inline styles for theming
(use the tint prop / data-attributes) · no new unlayered CSS · no
`!important` · no leading-bang utilities · no text below 10px · no color-only
status (pair with the exact words: VERIFIED, ⚠ FAIL).

## 6 · Modes

`[data-mode='liquid'|'focus'|'workstation']` on the root — **`workstation`
is the default** (every studio, every device; a stored choice is kept).
Workstation density overrides live ONLY in eagle-context (padding/numeral
size). The layout switcher is `SegmentedControl`-style chips — active accent
+ `--accent-fg`.

**Resizable panes.** Three edges drag and stay where the user leaves them:
the copilot's left rule (`copilot-resize`), the rule between the stage and
the **Analysis** rail (`analysis-rail`, workstation), and the bottom edge of
the document **Source** pane (`doc-viewer`). The handle is `SplitHandle` — a
hairline at rest, copper on hover or drag, 8px wide, `role="separator"`
carrying the size as its aria value, arrows/Home/End on the keyboard. No
grip icons, no double borders: the rule is the affordance. Sizes persist
(`eagleforge.copilotW` · `analysisH` · `docViewH`); the rail's `auto height`
returns to content height.

**The document itself.** A Document Studio shows the source above its
analysis: real PDF pages (white sheets on the ground, locally rasterized,
"show more" rather than all at once) or Word blocks, each labelled honestly
about what it is.

## 7 · The copilot is a chat

A fixed-height column, top to bottom: **header** (title + `＋ New chat`,
`■ stop` while the loop runs, the `trace` toggle, close) → **one status line**
(`flow-checklist`: sources profiled · studio committed · live phase, then the
owner chip) → **the conversation** — the user's words right-aligned in an
accent-soft chip, the agent's left in a hairlined bubble on the page ground,
tool traces as quiet mono rows, the task tree as a divided list, a typing
indicator while the loop runs, an empty state that offers the two zero-model
intents → **suggested-action chips** → **the composer** (`.eagle-composer`,
Enter sends, Shift+Enter breaks) → the model / owner line.

Diagnostics — jobs, kernel events, memory, model reasoning and the execution
trace — are **on demand**: the `trace` toggle appends them as a section below
the conversation (`agent-trace`). They never lead and never push the thread
out. Frozen hooks: `copilot-thread`, `task-tree`, `flow-checklist`,
`agent-trace-toggle`, `agent-trace`, `suggested-actions`, `agent-owner`
(docs/UI-CONTRACT.md).
