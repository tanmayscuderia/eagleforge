# Capability Registry

Every executable thing in Eagle Live is a **capability**: a manifest-declared
id with typed schemas, artifact compatibility, execution target, permissions
and a lazy `execute`. The registry is the bridge between the model (which only
selects) and the tools (which only execute).

## Manifest contract

```ts
interface CapabilityManifest {
  id: string;                       // 'eagle.data.query.v1'
  version: string;
  description: string;
  category: data|documents|images|media|code|viz|remote;
  tags: string[];
  inputSchema; outputSchema;        // JSON Schema subset
  accepts: string[]; produces: string[];   // artifact types
  executionTarget: browser-worker|browser-main|desktop|server|mcp;
  deterministic: boolean; cacheable: boolean;
  effects: none|local-write|external-write;
  timeoutMs: number;
  execute(input, ctx): Promise<unknown>;   // lazy — never imported at startup
  validate?(output): Promise<ValidationResult>;
}
```

## Registered today

| Id | Local/Remote | What it does |
|---|---|---|
| `eagle.data.import.v1` | browser | CSV → typed table + column profile (deterministic) |
| `eagle.data.aggregate.v1` | browser | group + sum/avg/min/max/count (deterministic) |
| `eagle.data.compute.v1` | browser | numeric ops — pricing math without a model |
| `jellykit.image.compress.v1` | browser | canvas re-encode → WebP, bytes never leave device |
| `eagle.documents.extract.v1` | **Eagle engine MCP** | Mortar document extraction (requires gateway credentials) |
| `eagle.perspective.visualize.v1` | **Eagle engine MCP** | Perspective visualization |
| `eagle.verify.satisfiability.v1` | **Eagle engine MCP** | z3 SAT/UNSAT verification |

Remote capabilities are **registered but honestly unavailable** without
gateway credentials (`E_UNAVAILABLE`) — never a fake success.

## Adapter patterns

- **EagleKit/OpenJellyKit** — every tool already ships `meta.ts` (declared
  fields) + `logic.ts` (pure processing): generating manifests from that
  metadata is mechanical; engines load lazily via the existing hosts.
- **Mortar** — the Eagle engine exposes the 14 document capabilities over MCP;
  their schemas convert 1:1 into manifests.
- **DuckDB-WASM** — worker-backed query/aggregate/import capabilities (in flight).
- **Eagle engine** — executed through `eagle-gateway` (bearer token, loopback
  or VPS-internal); token lives in credentials, never in code.

## Retrieval (dynamic tool discovery, spec §7)

`retrieve(objective, {acceptsArtifact, producesArtifact, limit})`:
1. filter by artifact compatibility + platform + permissions
2. lexical rank over id/description/tags (length-weighted)
3. return a 6–12 capability shortlist for the model

Planned weights: semantic 35% · lexical 25% · artifact compat 25% ·
historical success 10% · cost/latency 5% — tuned by Eagle Lab.

**Capability composition** is the roadmap headliner: the registry knows
`pdf → extracted → table → query → visualization` transitions, so the model
selects tools while the graph guarantees compatibility.
