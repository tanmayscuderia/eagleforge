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
SQL, compute and image processing. It is NOT true for model inference (text
context is sent to Fireworks) or Lens voice recognition (may use a
browser-vendor service depending on browser). Mortar document processing runs
on our gateway when configured — labeled as remote, never as local.

### Multi-slot key vault (Model Access Hub)

- Each provider slot (Fireworks, Nexus, Z.ai Coding, Z.ai API) is stored separately: plaintext ONLY in sessionStorage for the tab lifetime; the encrypted blob in localStorage covers all remembered slots as one AES-GCM payload keyed by a non-extractable WebCrypto key in IndexedDB.
- Threat model: defeats casual localStorage copying and XSS dump-and-exfiltrate of persisted keys; NOT a defense against full device or browser-profile compromise. The session map remains readable by same-tab script by design.
- Proxy surface: GET /fw/v1/models (client key or server key), GET/POST /zai/v1/models|chat/completions?plan=coding|api (client id.secret key required, validated server-side, glm-* allowlist, same token bucket + 256 KB body cap). Provider keys are never logged; fw_ patterns are scrubbed from error passthroughs. Chat-only plans (Z.ai Coding) expose no catalog endpoint: the proxy verifies the key with a 1-token chat call and returns the known GLM set, labeled `eagleNote`; invalid keys receive the provider's own 401, unmasked.
