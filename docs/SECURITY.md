# Security Model

## Enforcement in code

1. **Untrusted-data doctrine** — files, transcripts and screen text are data;
   the context compiler frames them as such; prompt-injection cannot become an
   instruction.
2. **Validated tool calls** — capability ids must be registered; inputs and
   outputs schema-checked per node.
3. **No generated JavaScript** — workspaces are declarative specs rendered by
   registry components only.
4. **SQL read-only** — `eagle.data.sql.v1` rejects INSERT/UPDATE/DELETE/DDL/
   PRAGMA/ATTACH/COPY (`E_SQL_READONLY`, `E_SQL_WRITE`); datasets are
   content-hash isolated; external access disabled.
5. **Server-side keys** — the Fireworks key and Eagle gateway token live in
   apps/api env (0600). The browser knows the api base only.
6. **Hardened proxy** — exact-path allowlist (`/fw/v1/chat/completions`),
   model allowlist (open-weight set), 256KB body cap, `max_tokens` clamp,
   per-IP token bucket (20 burst / 10 min), per-IP daily demo budget (300),
   CORS origin allowlist, loopback bind inside the container.
7. **Capture consent** — Lens voice/screen input is explicit, visibly
   indicated, instantly stoppable; observation mode cannot authorize effects.
8. **Session isolation** — caches and artifacts are workspace-scoped; the SQL
   query mutex serializes the shared `t` alias so overlapping queries can
   never read another dataset's rows (ISOLATION-E2E-001).
9. **Format detection before trust** — dropped files are classified by magic
   bytes; executables (MZ) and non-msg CFB containers are refused outright;
   nothing inside an archive auto-executes (caps: 50 MB / 200 entries /
   depth 2).
10. **Self-hosted OCR assets** — the tesseract core + English model are served
    same-origin from `/vendor/` (no third-party CDN at runtime).

## Capability classification

| Level | Examples | Policy |
|---|---|---|
| Read-only local | CSV analysis, profiling | allowed in-workspace |
| Local compute | math, charts, media analysis | allowed within resource budgets |
| Local artifact write | exports | allowed into authorized storage |
| External data | search via gateway | env-gated, restricted |
| External write | — | requires approval gate (designed) |

## Honest data-handling claims

"Files never leave your device" is **scoped**: it is true for ALL ingestion
(tabular, PDF/DOCX/PPTX/ODT/EPUB/RTF/EML/ICS/VCF/IPYNB/MSG, archives, OCR),
SQL, compute and image processing. It is NOT true for model inference (bounded
text context — schema, aggregates, excerpts — is sent to the connected
provider) or Lens voice recognition (may use a browser-vendor service
depending on browser). BYOK keys are transmitted to the hardened proxy for the
provider calls the user starts and are never persisted server-side. Mortar
document processing runs on our gateway when configured — labeled as remote,
never as local. Every UI surface states this accurately (hero copy, hub title,
key steps).

## Model-authored code — approval IS the boundary (`eagle.code.run.v1`)

- **No autonomous execution.** Model-authored JavaScript never runs on its own
  on any path — copilot loop, DAG plan node, `execute-tool`, direct invoke.
  The composer adds the id to the unplannable set, so a plan carrying it is
  rejected by `validateComposition`.
- **One-shot, payload-bound approval.** A human approves ONE exact payload
  (code + input tables). The approval issues a permit keyed by the SHA-256 of
  that payload; the capability's `execute()` consumes it — once. There is no
  session-wide "approved" flag; a second proposal needs its own approval, and
  a different payload cannot reuse a permit. Permits are revoked on every
  workspace replacement.
- **Approval exactness.** A proposal is an immutable record
  (`lib/codeApproval.ts`): id, exact input, payload fingerprint, the chat +
  workspace that received it. The approval button is bound to that ONE id — a
  newer proposal supersedes the older one, so an old button is rejected as
  `stale` and an approval from another chat/workspace as `owner`. The click
  never reads "whatever is pending now".
- **A Web Worker is NOT a security sandbox.** Disabled globals
  (fetch/XHR/WebSocket/importScripts/storage) are an isolation aid, not a
  boundary against hostile same-origin code. We do not advertise arbitrary
  JavaScript execution as "securely sandboxed"; the human approval gate is the
  real boundary today, and a stronger isolated execution context is future work.

## Kernel publish rules (what the model can and cannot do)

- Stage B (model recomposition) is a **candidate**: it executes against
  run-local staging, is business-checked against its OWN spec, and lands as
  ONE atomic store update (plan + spec + inputs + snapshot + receipt) only if
  the workspace is still exactly as it was (input version, build epoch, run
  identity, no user edit). Otherwise Stage A stands, untouched.
- **Keyless builds skip Stage B** — no doomed outbound request, no red job.
  The deployment is probed once per session with a zero-token `GET /models`.
- Model attribution (receipt `modelCalls`, memory, "recomposed ✓") is recorded
  only for a composition that actually committed.
- Availability is **enforced, not prompted**: needs-key, gateway and ui-only
  capabilities (derived from the registry and the deployment's keys) are
  rejected by the validator if planned; node caps, dependency declarations and
  required inputs hold after every repair round.
- Every workspace mutation (component.* / node.* / binding.update /
  constraint.add / dataset.join) is validated as a CANDIDATE before it
  installs, and the agent's `dispatch_action` returns the real outcome — a
  rejection is never reported as success.
- **Output validation is the truth.** The registry reports invalid outputs
  instead of throwing; every success message, rendered card,
  `tool.completed` event and memory write is gated on the capability's
  `validation` array.
- **Ownership + scope.** Each agent turn is bound to the chat, workspace and
  build epoch it started in; tools refuse to act for a superseded owner and a
  workspace replacement aborts the loop. DuckDB tables are scoped per
  workspace — another workspace's tables are neither listed nor queryable
  (`E_SQL_SCOPE`, `lib/tableScope.ts`). Facts are workspace-scoped and
  transcripts chat-scoped; provider keys are redacted before anything is
  stored as memory; `save_memory` refuses anything that looks like a
  credential.

### Multi-slot key vault (Model Access Hub)

- Each provider slot (Fireworks, Nexus, Z.ai Coding, Z.ai API) is stored separately: plaintext ONLY in sessionStorage for the tab lifetime; the encrypted blob in localStorage covers all remembered slots as one AES-GCM payload keyed by a non-extractable WebCrypto key in IndexedDB.
- Threat model: defeats casual localStorage copying and XSS dump-and-exfiltrate of persisted keys; NOT a defense against full device or browser-profile compromise. The session map remains readable by same-tab script by design.
- Proxy surface: GET /fw/v1/models (client key or server key)GET /fw/v1/models (client BYOK key; the env key only with `SERVER_KEY_FALLBACK=1` — never on the public deploy), GET/POST /zai/v1/models|chat/completions?plan=coding|api (client id.secret key required, validated server-side, glm-* allowlist, same token bucket + 256 KB body cap). Provider keys are never logged; fw_ patterns are scrubbed from error passthroughs. Chat-only plans (Z.ai Coding) expose no catalog endpoint: the proxy verifies the key with a 1-token chat call and returns the known GLM set, labeled `eagleNote`; invalid keys receive the provider's own 401, unmasked.

## Key precedence — BYOK-first, server fallback

A key the user adds in the browser (Model Access hub, validated against the live
catalog before it is applied, AES-GCM at rest) is used for THAT user's calls: it
travels as the bearer on every model and speech-to-text request — router calls,
direct calls and executor-run nodes (`byokCredentials(routerConfig)` in
`lib/feasibility.ts` is the single rule). The proxy (`apps/api/src/key.js`
`resolveUpstreamKey`) prefers a valid client bearer, and on a PUBLIC deployment
the env key serves NO request without one — `allowServerKey` defaults to false;
`SERVER_KEY_FALLBACK=1` opts in for local dev / private deployments only
(`/health` reports `byok-only` vs `fallback`). A visitor without a key gets an
honest 503, never the operator's quota. The header pill names the source (`your key`
· `server key`) so nobody has to guess. Only a Fireworks-usable slot's key may
reach `/fw/*`; a z.ai bearer never does. The approved-code sandbox never receives
any key. Keys are never logged, exported, ledgerized or stored server-side.
