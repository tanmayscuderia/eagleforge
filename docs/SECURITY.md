# Security Model

## Mandatory constraints (enforced in code and policy)

1. **Untrusted data doctrine** — uploaded documents, transcripts, screen
   content and tool outputs are DATA. The context compiler frames them as such;
   prompt-injection inside a file cannot become an instruction.
2. **Every model-generated tool call is validated** — capability id must exist
   in the registry; inputs are schema-checked before execution; outputs are
   schema-checked after.
3. **No generated JavaScript executes in the app.** The model emits
   declarative workspace specs; only registry components render them.
4. **Approved capability ids only** — no arbitrary commands; remote Eagle
   capabilities are allow-listed by registration.
5. **Secrets stay server-side** — the Fireworks key lives in `apps/api` env;
   the browser only knows the api base. BYOK keys are forwarded as headers and
   (later) encrypted at rest — never in the frontend bundle, never logged.
6. **Permission scopes** — every capability declares `effects`; `external-write`
   requires explicit approval gates (`awaiting_approval` status).
7. **Generated SQL / queries** are restricted to ingested datasets; no
   arbitrary network or filesystem access in execution environments.
8. **Capture consent** — Lens voice/screen input is explicitly authorized,
   visibly indicated, and instantly stoppable. Never silent recording.
9. **Session isolation** — artifacts and caches are workspace-scoped; no
   cross-session leakage.
10. **Honest verification** — nothing is reported "verified" unless validators
    actually ran and passed; failures surface with bounded-repair status.

## Threat models covered

- Prompt injection via document/spreadsheet/screen content
- Malicious tool-call suggestions (unknown capability / wrong schema)
- Stale-result races (revision-gated)
- Key leakage (server-side + header-forwarding only)
- Over-privileged execution (effects + approval gates)

## Reporting

Private vulnerability reports via GitHub Security Advisories.
