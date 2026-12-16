# Capability Registry

11 capabilities (v0.1.0 manifests): lazy `execute`, JSON input/output schemas,
artifact compatibility, effects, timeouts, optional independent validators.

## Local (browser)

| Id | What it does |
|---|---|
| `eagle.data.import.v1` | CSV → typed table + column profile (deterministic) |
| `eagle.data.aggregate.v1` | group + sum/avg/min/max/count |
| `eagle.data.compute.v1` | numeric ops incl. `discMul` (discount-adjusted multiply) |
| `eagle.data.sql.v1` | **DuckDB-WASM**: read-only SELECT/WITH over table `t`; write/DDL refused (`E_SQL_READONLY`) |
| `jellykit.image.compress.v1` | canvas re-encode → WebP, bytes never leave device |
| `jellykit.audio.trim.v1` | WebAudio trim + gain + linear fade → 16-bit WAV |
| `jellykit.audio.analyze.v1` | duration/channels/sample-rate + 200-bucket peak envelope |
| `eagle.media.video.inspect.v1` | seek-and-draw thumbnail strip + metadata |

## Remote (Eagle engine gateway — env-gated, honestly `E_UNAVAILABLE` without env)

| Id | What it does |
|---|---|
| `eagle.documents.extract.v1` | Mortar document extraction |
| `eagle.perspective.visualize.v1` | Perspective visualization |
| `eagle.verify.satisfiability.v1` | z3 SAT/UNSAT verification |
| `eagle.search.query.v1` | semantic search over indexed documents (Qdrant-backed) |

## Invocation contract

1. Input schema check → `E_BAD_INPUT` on violation.
2. `execute()` with `ExecutionContext` (workspace/session/run/node ids,
   AbortSignal, credentials — **never logged**).
3. Output schema check + capability validator → failed validation fails the
   node (bounded retry first).
4. Media/search capabilities never cache across distinct files; SQL datasets
   register per content-hash (`data_<hash>.csv`) supporting multiple datasets.

## Retrieval

`retrieve(objective, {acceptsArtifact, producesArtifact, limit})` filters by
artifact compatibility and ranks lexically (length-weighted + tag boosts).
Roadmap: semantic scoring + historical-success weights, tuned by Eagle Lab
(see [EVALS.md](EVALS.md)).
