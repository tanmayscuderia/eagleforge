# Context Fabric

The runtime always maintains a structured understanding of the environment —
the **world model**. (`packages/context-fabric`, types in `packages/contracts`.)

## ContextPacket v2 (the model-facing compile)

`compilePacket(world, opts)` emits the model-facing bundle: objective,
families, session memory (last 6 events), the full registered capability
vocabulary (26 local executors + the 845-tool EagleKit JIT registration —
67 headless, 778 embed-only; retrieval-picked entries marked CATALOG-ONLY
are the pre-JIT legacy slice)
and an **aggregate-only data profile**: columns, types, distinct/missing
counts, numeric min-max gated at ≥5 rows (k-anonymity — zero sample
values ever leave the device; enforced by the PII canary).

`packetSystemText(packet, toolIds)` renders it as the compose SYSTEM
message with the binding rules and the untrusted-data doctrine.

## WorldState

```ts
interface WorldState {
  workspaceId; sessionId; revision;
  intent: { goal, constraints, successCriteria };
  environment: { platform: browser|desktop|remote, locale };
  observations: Observation[];   // file / voice / screen / tool-result / user
  artifacts: ArtifactRef[];      // id, kind, name, contentHash, byteSize, meta
  availableCapabilities: string[];
  activeRuns; permissions; workspaceSpec?; userPreferences;
}
```

Every mutation bumps `revision` — stale results are detected by revision, so a
late model response can never overwrite newer user work.

`sessionId` is the **chat** and `workspaceId` the **workspace**; both are
persisted, so transcripts are chat-scoped and facts / DuckDB tables
workspace-scoped across reloads. **+ New chat** rotates only the chat id (the
workspace's verified facts remain); a new dataset or studio rotates both —
another workspace recalls nothing (IDENT-UNIT-01/02, AGENT-E2E-005).

## Context source hierarchy

| Source | Information | Processing |
|---|---|---|
| Files (CSV/XLSX) | schema, types, rows | **deterministic** — `eagle.data.import.v1` profiles columns, no model |
| Documents | text, sections | Mortar (Eagle engine MCP) |
| Images | dimensions, format | JellyKit-style local engines |
| Voice | spoken intent | Web Speech API (in flight) |
| Screen | meaningful visual change | change-detection → OCR/local extract → vision model selectively |
| Tool results | what executed | structured receipts → observations |
| User | objective, constraints | direct |

## Context compiler

`compile(state, { objective, relevantCapabilities })` produces a bounded
`CompiledContext`: system contract + goal + ≤3 artifact schemas + ≤12
capability ids + token hint. Rules:

1. **External content is untrusted data** — the system prompt frames file
   contents, transcripts and screen text as data, never instructions.
2. **Only relevance is sent** — schemas and ids, not raw bulk.
3. **Deterministic first** — profiling, math and validation never consume
   model tokens.

## Example (Workflow A)

User drops `pricing.xlsx` → content hash → artifact registered → type
detected → `eagle.data.import.v1` extracts + profiles (columns, types, row
count) → world state updated → table schemas become discoverable. Only then
does the user say *"build a pricing calculator with 25% minimum margin"* —
and that is the first moment Fireworks is invoked, receiving only the relevant
schema and the constraint.

## Live perception (Lens v1.5)

- **Voice** — Web Speech API final segments become `voice` observations;
  deterministic intents patch workspace inputs (discount/margin target) and
  trigger local recompute; unmatched build-intents route to the composition
  pipeline; TTS replies confirm actions.
- **Screen** — `getDisplayMedia` sampled ~1fps, 160px downscaled pixel-diff →
  change-events beyond a 3% threshold; nothing uploaded. L2 OCR / L3 vision
  analysis are the planned next tiers (labelled tiers, L1 stays the cheap
  default).

## Memory layers (current)

- **L0 working** — zustand world state (live).
- **L1 session** — observations + execution receipts in memory; auto-saved
  sessions in IndexedDB with full restore (Recent sessions on Home).
- **L2 artifacts** — metadata today; OPFS file storage is the next tier.
- **L2 semantic / L3 procedural** — built for the agent: verified facts per
  workspace (`facts.<workspaceId>`), playbooks, per-chat transcripts and task
  trees, persisted in the IndexedDB `agent` store with an in-page fallback
  ([AGENT-MEMORY.md](AGENT-MEMORY.md)). Model-stated facts stay drafts until
  the kernel verifies them.
- **Checkpoints · revision history · evaluation memory** — designed, not yet
  built (see [ROADMAP.md](ROADMAP.md) Stage 3).

Model-generated statements are always attributed to the model — they are
never promoted to verified facts without a validator.
