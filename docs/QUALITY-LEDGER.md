# Quality Ledger — machine-readable evidence per commit

Every claim about EagleForge is backed by a runner-produced record stored in
`quality/`. Numbers are never hand-written, copied between commits, or
substituted with model self-assessment. **Skipped and blocked never count as
passed.**

## Layout

```
quality/
├── latest.json               ← THE entry point (read this first)
├── latest/
│   ├── SUMMARY.md            human-readable rollup
│   ├── unit-results.json     vitest, per-test records
│   ├── browser-results.json  playwright, per-test records
│   ├── smoke-results.json    live-deployment checks
│   ├── performance.json      measured timings vs budgets
│   ├── model-evals.json      A–F configs (blocked without a server or BYOK key — EVALS.md)
│   ├── security-results.json enforcement status
│   └── environment.json      node/platform/target/generatedAt
├── history/<tested-sha>/     immutable manifest + summary per run
├── test-catalog.json         stable IDs ← titles + priorities + expected
├── capability-tests.json     capability → test mapping (drives coverage)
├── coverage-matrix.json      capability × dimension, from ACTUAL records
├── known-issues.json         honest limitations
└── schemas/                  JSON Schemas for records + manifest
```

## Record shape (EagleTestResult)

`{ testId, category, title, priority, status: passed|failed|skipped|blocked,
expected, actual, commitSha, environment, durationMs, modelCalls,
screenshotRefs, executionReceiptRefs, errors, startedAt, completedAt }`

## Stable IDs — the discipline

- Browser test titles **embed their ID**: `test('PRICING-E2E-004: …')`.
- Every title must exist in `quality/test-catalog.json`; **ledgerize exits 2**
  on any uncatalogued test, so IDs cannot drift and cannot be silently added.
- New capability? Add a `capability-tests.json` entry — the coverage matrix
  derives from it plus the actual ledger records.

## Identity: tested vs deployed

The build embeds its commit (`__EAGLEFORGE_BUILD__`, `dist/version.json`).
`quality:verify-deployment` fetches the live `version.json` and records
`testedCommit` vs `deploymentCommit` + match. A mismatch is recorded, never
hidden. If the host is unreachable from a runner, the suite records **BLOCKED**
(not failed) — the host's firewall refuses datacenter traffic.

## Commands

```bash
pnpm test:unit                 # vitest → quality/raw/unit-results.json
pnpm test:e2e                  # playwright → quality/raw/browser-results.json
pnpm test:smoke                # live deployment checks + perf evidence
pnpm eval:models               # GROUNDED A–F model eval (real router → validator → executor)
pnpm quality:stamp <raw…>      # bind raw evidence to the tree key (after every gate)
pnpm quality:report            # assemble quality/ from raw records (+ qualifications)
pnpm quality:verify-deployment # live version.json vs tested commit
pnpm quality:fixtures          # regenerate deterministic fixtures
```

## Qualifications (separate truths, never one green check)

`quality/latest.json.qualifications` reports four independent statuses:

| Qualification | Values | Meaning |
|---|---|---|
| `deterministicExecution` | verified · failed · not-verified | unit + browser gates, no P0 failures |
| `modelEnabledExecution` | verified · partial · failed · blocked | from the grounded eval — `blocked` means NOT verified (no provider access), independent of the deterministic result |
| `deploymentIdentity` | verified · mismatch · unknown | live `version.json` vs tested commit |
| `submissionReadiness` | ready · ready-with-limitations · not-ready | all of the above + evidence freshness |

`overallStatus` stays the deterministic roll-up; a passing deterministic
ledger never implies the model-enabled path was verified.

## Evidence provenance

- `commit.evidenceSource` names WHERE the gates ran: `github-actions` or
  `local (equivalent CI commands)`. With hosted Actions quota-blocked, the
  exact CI commands run locally and the ledger says so — no hosted run is
  claimed.
- Every raw file may carry a `<file>.key` sidecar (`pnpm quality:stamp`) with
  the tree key it ran on (HEAD + non-quality diff + untracked content). The
  ledger reports `suites.*.evidence.matchesTree`; a mismatch is surfaced in
  `qualifications.notes` and lowers readiness — old results can no longer be
  silently attributed to a newly modified commit.

## CI

- **Every commit** (`.github/workflows/ci.yml`): typecheck → unit (JSON, stamped)
  → build → **browser E2E against a local preview** (tests THIS commit, stamped)
  → ledger assembly → evidence artifact.
- **Live report** (`quality-report.yml`, scheduled + manual): SHA verification,
  live smoke, model evals, ledger assembly → bot commits with `[skip ci]`
  (paths-ignore prevents trigger loops).
- Host-unreachable runners record blocked evidence instead of failing.

## "Check now" reading order

1. `quality/latest.json` — overall status, suites, identity match
2. `quality/coverage-matrix.json` — what is verified per capability
3. `quality/latest/SUMMARY.md` — human rollup + critical failures
4. `quality/known-issues.json` — what is honestly not done
5. **Quality Lab** (Vault tab, in-app) renders the same ledger with the deploy-match badge.

## Integrity rules

1. Never fabricate, carry or beautify results. Carry-over between runs is
   explicitly marked (`carriedFrom: <sha>`).
2. Skipped/blocked are reported separately and never become green.
3. A P0 failure blocks release promotion (`docs/QUALITY-GATES.md`).
4. Personal data never enters fixtures or evidence — synthetic data only
   (see docs/SUPPORTED-FORMATS.md).
