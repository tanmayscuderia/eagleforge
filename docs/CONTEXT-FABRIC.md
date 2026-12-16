# Context Fabric

The runtime always maintains a structured understanding of the environment —
the **world model**. (`packages/context-fabric`, types in `packages/contracts`.)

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
