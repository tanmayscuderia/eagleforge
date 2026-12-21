# EagleForge Agent Interface — the canonical contract for LLMs and agents

Everything an LLM (in-browser copilot, MCP client, or external agent) needs to
**see, act, and design** inside EagleForge. The kernel keeps authority at every
step: agents propose, the kernel validates and executes.

## 1. Component vocabulary (design the UI with these)

`WORKSPACE_COMPONENT_TYPES` (packages/contracts) is the single source of truth —
the renderer registry, validators, compose prompts and the MCP server all read
the same array. Current set:

`metric · trustgauge · slider · select · table · barchart · line · pie · rulecheck · badge · text · dagview · export · card · list · searchinput · evidence · waveform · videoinspector · image · audio · stattile · heatmap · timeline · progress · quote · medialist · perspective · spectrogram · kittool`

Design hints per type (purpose · props · bindings) live in
`apps/web/src/workspace/renderer.tsx → COMPONENT_DOCS` and are injected into
the compose prompt verbatim — the model never designs from a stale list.
**kittool** embeds a live EagleKit tool run in the card: `props.toolId` must be
a `jellykit.*` id from the catalog; embed-only ids need the deployed EagleKit
app export and fail honestly with `E_KIT_ABSENT` (headless ids run in-browser
regardless). The copilot's `dispatch_action` description derives the same
vocabulary from the registry (AGENT-UNIT-031 pins them together) — no surface
hand-lists components.

### Flow dimensions (what makes the UI dynamic)

| Dimension | Where | Effect |
|---|---|---|
| `props.region` (`main\|left\|right\|bottom`) | any component | Workstation mode docks the card into that region; Liquid keeps the joined-cell grid flow |
| `props.linkedTo` `{componentId, keyField}` | table/list/barchart | The card **filters or highlights to the selection** published by that component (chart ↔ table, transcript ↔ rows) |
| `buttons` `[{label, actionType, arguments}]` | any component | One-click kernel actions rendered on the card — dispatcher-gated |
| `span` 1–12 | any component | Grid column width (joined hairline cells — one hairline between neighbors) |
| `prominence` (`hero\|compact`) | metric/stattile | Editorial hierarchy; focus mode picks the hero as primary |

## 2. Acting: ActionRequest through the ONE dispatcher

Every mutation — human or model — flows through `dispatchWorkspaceAction` /
`dispatchAction` in `apps/web/src/App.tsx`:

```json
{ "actionId": "uuid", "workspaceId": "…", "baseRevision": 12,
  "actionType": "compute|filter|open-panel|execute-tool|compose-workspace|request-approval|create-artifact",
  "arguments": { "…": "…" } }
```

- `baseRevision` must equal the current workspace revision — **stale requests
  are rejected**, never applied (UI-06 proves it).
- `compute|filter` set a plan input (recompute follows via the DAG);
  `create-artifact` writes from the committed snapshot only;
  `compose-workspace` rebuilds; `execute-tool` runs a capability.
- Reading state: `get_workspace_state` (MCP/copilot tool) returns title,
  revision, inputs, node statuses, verification badge, last events, selection.

## 3. Tool calling (the agentic copilot)

`apps/web/src/lib/agentLoop.ts` runs a bounded (≤8 turn, wall-clock-capped)
tool loop over the same chat-completions lane. The loop carries layered memory
(see `docs/AGENT-MEMORY.md`), maintains a session task tree, reflects
(thinking enabled, bounded) after tool failures, and is stoppable
(AbortController → Jobs panel → honest "what completed" reply).

**Thinking stream.** When the host passes `onThinking`, every model turn of the
run streams (SSE through `apps/api` — `chat({ stream: true, onDelta })` in
`@eagle/intelligence-router`; the assembled outcome is identical to the buffered
path's, and a non-stream JSON body is accepted as a fallback). Phases:
`thinking` (reasoning tokens, live) → `working` (tools executing) → `writing`
(answer tokens arriving but WITHHELD). Replies are always returned whole —
reasoning is a stream, never a conversation turn. The panel names itself
**Agent** while it runs. Tools:

| Tool | Effect |
|---|---|
| `get_workspace_state` | read-only: committed snapshot, inputs, ingested `files` (name/kind/`ref` — capabilities resolve media by `fileRef`), events, selection |
| `check_feasibility` | zero-cost deterministic oracle: is this ask executable on THIS deployment? Verdict `now / needs / gateway / ui-only / unknown` + nearest local alternatives — no tokens, no execution. DERIVED: retrieval over the registry, availability resolved from each manifest's `requires` key class |
| `list_capabilities` | browse the REAL inventory: ranked shortlist (`query`) or the core set — id, tier, input names, `requires`. Use it whenever unsure; the vocabulary is CLOSED |
| `compose_workspace` | rebuild for an objective (stage A deterministic + model upgrade) — this GENERATES UI. **Returns the REAL outcome**: `{ok, summary}` with `no-dataset` / `stale` / `reattach` reasons; media, image, document and combined studios rebuild through THEIR builders |
| `dispatch_action` | one ActionRequest through the dispatcher (stale-gated) — includes `component.add/update/remove` (incremental UI generation over the 30-component vocabulary), `binding.update`, `node.*`, `constraint.add`, `dataset.join`. **Returns the REAL outcome** (`{ok, summary}`): it resolves when the kernel has applied or rejected the action — a rejection (stale `baseRevision`, invalid candidate, unknown component) is never reported as success |
| component-op gate | every component op is validated as a CANDIDATE — the op is applied to a clone, the result is validated, and only then installed. Incrementally: only NEW errors block the op — pre-existing drift elsewhere (e.g. a stale binding from compose) never freezes future UI ops. `node.*` ops run the full composition validator (availability, DAG, cap) against the candidate plan |
| `run_capability` | execute any REGISTERED capability by its exact registry id, validated output returned. Unknown ids are rejected BEFORE invoke with nearest registered ids (did-you-mean); a failed id is dead for the run (circuit breaker); success is gated on the capability's OUTPUT validation (an invalid output is reported as failed, never credited); `eagle.code.run.v1` needs a ONE-SHOT user approval of the exact code + tables payload — the approval button is bound to ONE immutable proposal, so an old button can never approve a newer payload (no reusable "approved" state; a plan node can never carry it) |
| `propose_actions` | render 1–4 one-click action buttons for the user (deduped by label) |
| `update_tasks` | maintain the session task tree: `op=add` (plan first for multi-step asks), `op=update` (done/failed/blocked + note), `op=replace` (re-plan after failure; completed history stays) — the plan/backtrack/proceed mechanism |
| `save_memory` | persist a durable workspace fact (kinds: dataset / result / error / preference / fact) — recall is automatic on every future turn. Model-stated facts are DRAFTS until a kernel-verified run confirms them; anything that looks like a credential is refused |
| `inspect_run` | read the execution record — snapshot verification, node statuses, receipt totals, typed events; ground truth for "what was done" |
| `query_data` | read-only SQL (SELECT/WITH) over the CURRENT workspace's registered DuckDB tables — spreadsheets, document page tables, derived tables; capped at 200 rows; another workspace's tables are rejected (`E_SQL_SCOPE`) |
| `list_tables` | list the current workspace's registered tables with their schema (columns + types) — call before `query_data` |

Deterministic loop-control intents are handled BEFORE any model call (zero
tokens, work keyless): `stop` aborts the run, `continue`/`go back` operate the
task tree, `what did you do` answers from the tree + execution record.

**Ownership.** Every turn is bound to the chat, workspace and build epoch it
started in. A tool may act only while that owner is current (`superseded`
otherwise); a reply lands only in its owner's transcript; a workspace
replacement stops the loop. See docs/AGENT-MEMORY.md.

Mutations execute only through the dispatcher. Lanes without function-calling
support fall back to the JSON compose protocol, labeled.

## 4. Compose contract (designing a whole workspace)

One JSON document: `{intent, plan: {nodes: [{id, capabilityId, input bindings,
dependencies, validators, approvalRequired}]}, workspace: {components}}`.
`validateComposition()` checks every id/field/ref/type against the registry —
invalid → bounded repair (≤2 rounds, 8-turn budget, 20-node cap) → still
invalid → **labeled deterministic fallback**. The executor runs validated nodes
locally (DuckDB-WASM, WebAudio, canvas, tesseract) or via the Eagle gateway,
then commits one CAS-guarded snapshot.

Plans may also declare **`milestones`** (ordered checkpoint groups over node
ids — the executor halts honestly at the first failed milestone instead of
burning the rest of the run; per-milestone status lands on the receipt and a
`milestones-<rev>` timeline card) and **`deferred`** steps (needs-key/gateway
work — named with its unlock reason + nearest alternative, never faked). Both
lean on the packet's feasibility matrix (docs/TOOL-CALLING.md §2) as the
availability ground truth.

## 5. Capability ids (executable today)

Read them from `eagleforge_catalog` (MCP) or `registry.all()` — highlights:
`eagle.data.compute.v1 · eagle.data.aggregate.v1 · eagle.data.join.v1 ·
eagle.data.import_table.v1 · eagle.document.extract.v1 · eagle.search.query.v1 ·
eagle.perspective.visualize.v1 · eagle.verify.satisfiability.v1 ·
jellykit.audio.trim.v1 · jellykit.audio.analyze.v1 · eagle.media.video.inspect.v1 ·
jellykit.image.compress.v1`.

**Plus the EagleKit JIT vocabulary (all 845 tools registered).** Tools whose
EagleKit host speaks a headless contract (`calculate(input)`,
`convert(text|file, options)`, `run(text, options)`) execute headlessly NOW
(tag `headless` — 67 at ship, grows per adapter); the rest register as
`embed-only` — a bare execute returns `E_KIT_EMBED`, never a fake result, and
`jellykit.embed.run.v1` runs the real tool page through the same-origin kit
embed bridge when the export is deployed (`E_KIT_ABSENT` when it is not).
Agents filter the MCP catalog by tag (`headless` / `embed-only`).

## 6. Events (what the UI reacts to)

Typed `EagleEvent`s (contracts): `file.profiled · dataset.loaded ·
dataset.selected · ui.action.invoked · model.plan.proposed · model.plan.rejected ·
workspace.committed · memory.retrieved · screen.capture.accepted · …` — each
carries `correlationId, inputVersion, workspaceRevision, origin`. The copilot's
progress checklist and the Events panel render this stream; nothing decorative.

## 7. Honesty rules (non-negotiable)

Deterministic fallback is labeled, never presented as model success · no
arbitrary JS/HTML from models · build-time allowlisted imports only ·
memory is inspectable and revocable · consent capture shows a visible
indicator · queue dedup ≠ exactly-once (separate operation ledger) · an
invalid tool output is a failure, never a success · an old approval can
never approve a newer payload · a late turn can never touch a workspace it
was not asked in.

## 8. Business recipes & workspace identity

**60 business recipes** (`apps/web/src/templates/businessRecipes.ts`, schema
`eagleforge.business-recipes.v2`) are declarative launchers over the FIVE
native studios — 12 families × 5 (Executive · Finance · Sales · Customer
operations · Data · Documents · Media · Engineering · Research · Projects ·
E-commerce · General). A recipe names triggers, a base studio, semantic
output slots (NOT node refs), guided steps, follow-up intents and what
verification means; it carries no execution logic. The kernel runs the base
builder; Stage B and the copilot receive the recipe as a bounded hint; the
follow-ups are intents resolved to real tools through the loop. Details:
docs/BUSINESS-RECIPES.md.

Readiness is DERIVED, never read off the descriptor: `Runs now` (base studio
+ inputs present, every capability local) · `Guided` (the studio opens with
the objective; specialized steps guided — missing columns named) · `Needs
input` · `Preview only` (a declared capability is absent or interactive-only
here). Launching never loads a synthetic sample over a real dataset; the
sample is an explicit choice and the workspace banner says `sample data —
synthetic`.

**Identity**: `world.sessionId` is the chat, `world.workspaceId` the
workspace; both persist across reloads. + New chat keeps the workspace (its
facts and tables) and starts a fresh history; a new dataset is a new
workspace and chat; restoring a session re-adopts its ids. The copilot
header shows the owner (`chat … · ws … · run …`). Full model:
docs/AGENT-MEMORY.md.
