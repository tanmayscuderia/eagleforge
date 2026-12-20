# EagleForge — Design System (DESIGN.md)

**Identity:** Warm Editorial Bento — ivory canvas, color-wash stage, ink-navy
anchor, function-tinted tiles, Fraunces numerals, Inter UI. Zero visible
borders: separation by tint + shadow only. Dark is a first-class twin driven
by `[data-theme='dark']` (not the OS).

Product contract: [PRODUCT.md](./PRODUCT.md) · Frozen DOM hooks:
[docs/UI-CONTRACT.md](../../docs/UI-CONTRACT.md) · Baselines:
[design-baseline/](./design-baseline/).

**Brand mark.** A serif **E** inside a thin square — `IconBrand`
(`ui/icons.tsx`, `currentColor`, 1.5px stroke like every icon) beside the
letterspaced `EAGLEFORGE` wordmark in the header; the favicon
(`public/favicon.svg`) sets the same mark on `--navy` with the `--accent`
square and ivory strokes. It uses the palette above — no separate brand colors.

## 1 · The cascade contract (non-negotiable)

`styles.css` declares, in order: **tokens** (`:root`, `[data-theme='dark']`)
→ `@theme inline` (token→utility bridge) → `@layer base` →
`@layer components` → (Tailwind `utilities`) → `@layer eagle-context`.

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

Colors (runtime vars, auto-flip): `--ink/--ink-2/--muted` (text hierarchy) ·
`--navy/--navy-2` (the single dark anchor) · `--accent` (action blue) ·
`--coral/--ok/--warn/--danger` (signals) · tint families
`--tint-data|money|ai|verify|media|slate|coral` (function-colored cards).
`@theme inline` exposes them as utilities: `text-ink`, `bg-navy`,
`text-muted`, `text-accent`… Tints go through `Card tint="money"` (sets
`--card-tint`), not raw utilities.

Type: Inter Variable for UI (`--font-ui`), Fraunces Variable for display
numerals/headlines (`--font-display`, class `font-display`, numerals
`eagle-num` — lining, tabular). Scale: 10px micro-label · 11px chip/label ·
13px body-UI · 14px body · 16px emphasis · 24px stat · 32–64px hero numeral.
Labels are `.eagle-label` (10px, 0.09em, uppercase). Mono is
`.eagle-mono` + `tabular-nums` for all figures.

Space & radius: card radii `--r-xl 28 / --r-lg 22 / --r-md 18`; padding
vocabulary `.eagle-compact` (10/12) · default card padding 16–20 · hero
24–28. Shadows only: `--shadow-card`, `--shadow-float`; hairline
`--hairline` for table rows alone.

## 3 · Primitives (`src/ui/primitives.tsx`)

The approved chrome vocabulary — new UI composes these before writing CSS:
`Card` (tile, tint/strong/hover) · `Chip` (neutral pill) · `Badge`
(ok/warn/danger/neutral, fixed both-theme colors) · `Button`
(primary/ghost/danger/coral, sm/md) · `Row` (icon-chip row) · `Stat` (label +
hero numeral + honest delta) · `Ring` (computed trust, 0–100) · `Bar` ·
`Slider` (live fill, labeled) · `Table` (semantic, numeric right-align) ·
`SegmentedControl` (radiogroup; active = accent + white). Guarded by
`src/ui/primitives.test.tsx` (PRIM-*).

Rules: icons decorative (`aria-hidden`); every control labeled
(`aria-label`/`aria-labelledby`); deltas show direction honestly (▲/▼ with
sign-aware color); rings never lie — they render committed-snapshot values
only.

## 4 · Motion

Springs: `--spring cubic-bezier(.34,1.56,.64,1)`, ease-out
`cubic-bezier(.22,1,.36,1)`. Entrances: `.eagle-settle` (dock), stagger
`.eagle-stagger` (max 9 slots), `.eagle-bar` grow, `.eagle-delta` pop.
`prefers-reduced-motion` kills all of it (eagle-context).

## 5 · Don'ts

No borders on tiles · no glass besides `eagle-card/eagle-shell-pill/eagle-dock`
(`.glass*` are legacy aliases) · no raw hex in TSX (use tokens/utilities) ·
no inline styles for theming (use tint prop / data-attributes) · no new
unlayered CSS · no `!important` · no leading-bang utilities · no text below
10px · no color-only status (pair with the exact words: VERIFIED, ⚠ FAIL).

## 6 · Modes

`[data-mode='liquid'|'focus'|'workstation']` on the root. Workstation density
overrides live ONLY in eagle-context (padding/numeral size). The layout
switcher is `SegmentedControl` — active segment accent+white (the Phase 0
capture documented why).
