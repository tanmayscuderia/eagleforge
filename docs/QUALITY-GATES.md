# Quality gates

A change may ship only when **all P0 gates** hold for the tested commit:

1. **Typecheck** — zero TS errors across the workspace.
2. **Unit** — all vitest suites pass (parsers, kernel CAS, SQL policy, voice intents, golden cross-format totals, recipes, approval exactness, table scope, identity, agent memory).
3. **Browser E2E** — all catalogued tests pass against the target build.
4. **Isolation** — no cross-dataset contamination through the shared query alias (ISOLATION-E2E-001), and no cross-workspace leak: DuckDB tables are scoped per workspace (SCOPE-UNIT-01…03).
5. **Persistence** — restore after reload shows the committed snapshot with **zero model calls** (PRICING-E2E-004).
6. **Security** — SQL policy (read-only/CTAS-only, no external locations) enforced through real execution; untrusted executables refused.
7. **Deployment identity** — `version.json` on the deploy equals the tested commit (`quality:verify-deployment`).
8. **Live smoke** — the standing audit passes against the deployment (nightly cron + `pnpm deploy:live` gate): identity, pitch home, AI pill, hub honest-rejection, verified pricing flow, design markers, vault tabs.
9. **Agent & recipe integrity** — turns are owner-bound and stopped on a workspace switch (AGENT-E2E-008); + New chat keeps the workspace's verified facts while another workspace recalls none (AGENT-E2E-005); an old approval can never approve a newer payload (AGENT-E2E-006); an invalid tool output is never success (AGENT-E2E-007); `compose_workspace` reports the real outcome (AGENT-E2E-009); a recipe launch never overwrites a real dataset (RECIPE-E2E-001).

P1 failures do not block a demo push but must be recorded in `quality/known-issues.json`.
Skipped/blocked tests are reported separately and never counted as passed.
