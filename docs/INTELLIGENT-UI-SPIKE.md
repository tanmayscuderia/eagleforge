# Eagle Intelligent UI — spike report (Phase 5) · GO/NO-GO

**Verdict: NO-GO** for a second, model-driven renderer. The model-adaptive
interface goal is already met — and best served — by the typed workspace spec
over the ONE dispatcher. Date: 2026-12-19. Spike budget respected: research +
this report, no `packages/intelligent-ui` scaffold.

## The ask

Render AI-proposed interfaces over committed snapshots such that every
interaction flows through the ONE dispatcher (`dispatchWorkspaceAction`) and
nothing the model emits executes arbitrarily (no model-supplied JS/HTML/URLs
— non-negotiable, docs/SECURITY.md).

## Candidate evaluated: OpenUI (wandb/openui, Apache-2.0, 23k★)

- **What it is**: an LLM→UI *generator*. The model emits raw
  HTML + Tailwind (+ JS after "convert to React"), rendered live in a
  sandboxed preview. There is no declarative "OpenUI-Lang" renderer library —
  the render artifact IS HTML.
- **Render model**: generated markup strings; runtime = browser HTML
  interpretation.
- **Action model**: interactions are arbitrary inline JS inside the generated
  artifact. There is no typed action channel to bridge.
- **Security model**: isolation only via iframe sandbox. Rendering generated
  HTML outside a sandbox executes model-authored JS — prohibited here.
  Inside a sandbox, actions cannot reach the dispatcher without a postMessage
  bridge that re-introduces an untyped, unfalsifiable action surface —
  exactly what the dispatcher contract exists to prevent.

## Verdict reasoning (against the non-negotiables)

| Requirement | OpenUI-style renderer | Typed workspace spec (shipped) |
|---|---|---|
| No arbitrary JS/HTML from the model | ❌ HTML is the artifact | ✅ schema-validated component specs (`validateComponentSpec`) |
| Actions through the ONE dispatcher | ❌ inline JS, postMessage bridge only | ✅ buttons/sliders → `ActionRequest`, kernel-gated |
| CSP-safe without sandboxes | ❌ needs iframe sandbox | ✅ plain DOM, no sandbox |
| Reads only committed snapshots | ⚠️ bridge would decide | ✅ renderer reads committed snapshots only |
| Honesty (provisional vs verified) | ❌ artifact has no state semantics | ✅ verification badge matrix per snapshot |

The workspace renderer already delivers the product outcome — the model
*designs* interfaces (30 component types, bindings, regions, linked views,
buttons), the kernel *executes* them. A parallel renderer would duplicate that
surface while weakening every guarantee above.

## Revisit conditions (what would flip this to GO)

1. A **declarative, CSP-safe UI language** with a typed action vocabulary
   (no JS emission) reaches production quality — then map its schema onto
   `WorkspaceComponent` and gate every action through the dispatcher.
2. The Eagle perspective module's workspace contract grows a generic
   declarative panel type that can host model-proposed **view configs**
   (not code) — the Phase 4 pivot integration (property-API + restore,
   bounded by schema validation) is the template for that path.
3. A concrete user need appears that the 30-component vocabulary cannot
   express AND that a declarative extension cannot cover cheaply — extend
   the vocabulary first (contracts → renderer REGISTRY → docs), per the
   kernel contract.

## What shipped in this phase instead

- Phase 4 (this branch): Perspective power-up — real pivot configs over the
  5.9 viewer, live recompute through the capability port, honest row chip,
  cross-filter selection, linked-view narrowing (docs/WORKSPACE-RENDERER.md).
- The copilot remains the model's *voice*; the workspace spec remains its
  *hands* — both kernel-gated.

**Decision**: close the spike as NO-GO. Keep this document as the record;
do not scaffold `packages/intelligent-ui` until a revisit condition holds.
