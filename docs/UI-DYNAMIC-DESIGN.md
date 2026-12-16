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
