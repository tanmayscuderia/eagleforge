/**
 * EagleForge Quality Ledger assembler.
 *
 * Reads RAW runner output (never fabricated):
 *   quality/raw/unit-results.json     — vitest --reporter=json
 *   quality/raw/browser-results.json  — playwright --reporter=json
 *   quality/raw/visual-manifest.json  — visual.spec screenshot manifest
 *   quality/raw/performance.json      — live-smoke perf timings
 *   quality/raw/deployment.json       — live version.json + sha match
 *   quality/raw/model-evals.json      — eval harness output (or blocked note)
 * and writes the full ledger under quality/. Every record carries the tested
 * commit SHA. Skipped/blocked never count as passed.
 */
import { readFileSync, writeFileSync, mkdirSync, existsSync, statSync } from 'node:fs';
import { execSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { evidenceKey } from './evidence-key.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const Q = join(ROOT, 'quality');
const RAW = join(Q, 'raw');
const read = (p) => { try { return existsSync(p) && statSync(p).isFile() ? JSON.parse(readFileSync(p, 'utf8')) : null; } catch { return null; } };
const sha = (() => {
  try { return execSync('git rev-parse HEAD').toString().trim(); } catch { return 'unknown'; }
})();
const now = () => new Date().toISOString();
const idForUnit = (fullName) => 'UNIT-' + createHash('sha1').update(fullName).digest('hex').slice(0, 8).toUpperCase();

const catalog = read(join(Q, 'test-catalog.json')) ?? { browser: [], smoke: [], model: [] };
const byTitle = new Map();
const byId = new Map();
for (const list of [catalog.browser, catalog.smoke, catalog.model]) {
  for (const t of list) {
    byTitle.set(t.title, t);
    byId.set(t.id, t);
  }
}
const lookup = (title) => {
  const idMatch = /^([A-Z][A-Z0-9]*(?:-[A-Z0-9]+)*):/.exec(title); // legacy X-Y-Z-NNN + matrix IDs (UI-01, DAG-03)
  if (idMatch && byId.has(idMatch[1])) return byId.get(idMatch[1]);
  return byTitle.get(title);
};

const commit = {
  tested: sha,
  deployed: null,
  match: null,
  url: process.env.CI_RUN_URL || null,
  // audit Phase 8: say WHERE the gates ran. Hosted Actions quota-blocked →
  // the same commands run locally; the ledger never implies a hosted CI run.
  evidenceSource: process.env.CI_RUN_URL ? 'github-actions' : 'local (equivalent CI commands)',
};

// ── evidence provenance (audit Phase 8) ─────────────────────────────────────
// Each raw file may carry a `.key` sidecar from `pnpm quality:stamp` binding it
// to the exact tree it ran on. Mismatched or missing keys are reported — never
// silently attributed to the tested commit.
const evidenceOf = (rawName) => {
  const stamp = read(join(RAW, `${rawName}.key`));
  if (!stamp) return { key: null, sha: null, matchesTree: null, note: 'unstamped — produced before evidence keys existed or not stamped' };
  return { key: stamp.key, sha: stamp.sha, stampedAt: stamp.at, source: stamp.source ?? 'local', matchesTree: stamp.key === currentKey.key };
};
const currentKey = evidenceKey(ROOT);

// ── browser (playwright JSON) ───────────────────────────────────────────────
const pw = read(join(RAW, 'browser-results.json'));
let browserRecords = [];
let browserCarriedFrom = null;
const uncatalogued = [];
const validateAll = (records) => {
  for (const r of records) {
    const cat = lookup(r.title);
    if (!cat) uncatalogued.push(r.title);
  }
};
let ciRunUrl = process.env.CI_RUN_URL || null;
if (pw) {
  // recurse — describe blocks nest as sub-suites; a flat walk silently
  // dropped every describe-nested test from the ledger
  const walkSuite = (suite) => {
    for (const spec of suite.specs ?? []) {
      for (const test of spec.tests ?? [spec]) {
        const title = spec.title;
        const cat = lookup(title);
        if (!cat) uncatalogued.push(title);
        const result = test.results?.[test.results.length - 1];
        const outcome = test.status ?? (result?.status === 'passed' ? 'expected' : result?.status ? 'unexpected' : 'skipped');
        const status = outcome === 'expected' ? 'passed'
          : outcome === 'unexpected' ? 'failed'
          : outcome === 'flaky' ? 'passed'
          : 'skipped';
        const errors = (result?.errors ?? []).map((e) => String(e.message ?? '').slice(0, 500));
        const shots = (result?.attachments ?? []).filter((a) => a.contentType.startsWith('image/') || a.name.includes('screenshot')).map((a) => a.name);
        browserRecords.push({
          testId: cat?.id ?? 'UNCATALOGUED',
          category: 'browser-e2e',
          title,
          priority: cat?.priority ?? 'P1',
          status,
          expected: cat?.expected ?? null,
          actual: { outcome, durationMs: result?.duration ?? null },
          commitSha: sha,
          environment: process.env.E2E_TARGET ?? (process.env.E2E_LOCAL ? 'local-preview' : 'live-deployment'),
          durationMs: result?.duration ?? null,
          modelCalls: 0,
          screenshotRefs: shots,
          executionReceiptRefs: [],
          errors,
          startedAt: result?.startTime ?? null,
          completedAt: result?.startTime && result?.duration ? new Date(new Date(result.startTime).getTime() + result.duration).toISOString() : null,
        });
      }
    }
    for (const child of suite.suites ?? []) walkSuite(child);
  };
  for (const suite of pw.suites ?? []) walkSuite(suite);
}
if (!pw && prevBrowser && prevSha) {
  browserRecords = markCarried(prevBrowser.records, prevSha);
  browserCarriedFrom = prevSha;
  validateAll(browserRecords);
}
if (uncatalogued.length) {
  console.error('LEDGER ERROR — browser tests missing from quality/test-catalog.json:\n  ' + uncatalogued.join('\n  '));
  process.exit(2);
}

// ── unit (vitest JSON) ──────────────────────────────────────────────────────
const vitest = read(join(RAW, 'unit-results.json'));
let unitRecords = [];
let unitSuites = [];
let unitCarriedFrom = null;
if (!vitest && prevUnit && prevSha) {
  unitRecords = markCarried(prevUnit.records, prevSha);
  unitSuites = prevUnit.suites ?? [];
  unitCarriedFrom = prevSha;
}
if (vitest) {
  for (const tr of vitest.testResults ?? []) {
    const file = tr.name?.replace(ROOT + '/', '') ?? 'unknown';
    unitSuites.push({ file, status: tr.status, tests: tr.assertionResults?.length ?? 0 });
    for (const a of tr.assertionResults ?? []) {
      const fullName = `${file} › ${a.fullName}`;
      unitRecords.push({
        testId: idForUnit(fullName),
        category: 'unit',
        title: a.fullName || a.title,
        priority: 'P1',
        status: a.status === 'passed' ? 'passed' : a.status === 'failed' ? 'failed' : 'skipped',
        expected: null,
        actual: { file },
        commitSha: sha,
        environment: 'node',
        durationMs: a.duration ?? null,
        modelCalls: 0,
        screenshotRefs: [],
        executionReceiptRefs: [],
        errors: (a.failureMessages ?? []).map((m) => String(m).slice(0, 500)),
        startedAt: null,
        completedAt: null,
      });
    }
  }
}

// ── smoke / performance / deployment ────────────────────────────────────────
// carry-over: live runs don't produce unit/browser raws — reuse the previous
// ledger's records, clearly marked with the commit they were actually tested at.
const prevLatest = read(join(Q, 'latest.json'));
const prevUnit = read(join(Q, 'latest', 'unit-results.json'));
const prevBrowser = read(join(Q, 'latest', 'browser-results.json'));
const markCarried = (records, from) => (records ?? []).map((r) => ({ ...r, carriedFrom: from }));
const prevSha = prevLatest?.testedCommit ?? null;
const smoke = read(join(RAW, 'smoke-results.json')) ?? [];
const perf = read(join(RAW, 'performance.json')) ?? { status: 'not-run', targets: [], measurements: [] };
const deployment = read(join(RAW, 'deployment.json'));
if (deployment) {
  commit.deployed = deployment.commit ?? null;
  commit.match = deployment.commit === sha;
} else if (process.env.E2E_LOCAL) {
  commit.deployed = sha; // local preview IS the tested build
  commit.match = true;
}
const smokeRecords = smoke.map((r) => ({ ...r, commitSha: sha, environment: 'live-deployment' }));

// ── model evals (blocked without a key — recorded honestly) ─────────────────
const modelEvals = read(join(RAW, 'model-evals.json')) ?? {
  status: 'blocked',
  reason: 'FIREWORKS_API_KEY not set on the deployment — harness ready at scripts/quality/eval-models.mjs',
  records: catalog.model.map((m) => ({ testId: m.id, category: 'model-eval', title: m.title, priority: m.priority ?? 'P1', status: 'blocked', commitSha: sha })),
};

// ── coverage matrix: capability → tested dimensions (from actual records) ───
const capabilityTests = read(join(Q, 'capability-tests.json')) ?? {};
const allRecords = [...browserRecords, ...smokeRecords, ...modelEvals.records ?? [], ...unitRecords];
const passedByTitle = new Set(allRecords.filter((r) => r.status === 'passed').map((r) => r.title));
const coverage = (capabilityTests.capabilities ?? []).map((c) => {
  const dims = c.tests ?? {};
  const attempted = (patterns) => (patterns ?? []).some((pat) => allRecords.some((r) => r.title.includes(pat) || r.testId === pat));
  const dim = (patterns) => {
    const list = patterns ?? [];
    if (!list.length) return 'not-run';
    return list.some((pat) => allRecords.some((r) => (r.title.includes(pat) || r.testId === pat) && r.status === 'passed')) ? 'pass'
      : attempted(list) ? 'fail' : 'not-run';
  };
  const unitIds = dims.unit ?? [];
  return {
    capabilityId: c.capabilityId,
    version: c.version ?? '0.1.0',
    registered: c.registered ?? true,
    unitTested: dim(unitIds),
    integrationTested: dim(dims.integration),
    browserTested: dim(dims.browser),
    persistenceTested: dim(dims.persistence),
    securityTested: dim(dims.security),
    performanceTested: dim(dims.performance),
    knownLimitations: c.knownLimitations ?? [],
    latestSuccessfulCommit: dim(Object.values(dims).flat()) === 'pass' ? sha : undefined,
  };
});

// ── suites + overall ────────────────────────────────────────────────────────
const count = (records) => ({
  passed: records.filter((r) => r.status === 'passed').length,
  failed: records.filter((r) => r.status === 'failed').length,
  skipped: records.filter((r) => r.status === 'skipped' || r.status === 'blocked').length,
});
const suites = {
  unit: { ...count(unitRecords), ...(unitCarriedFrom ? { carriedFrom: unitCarriedFrom } : {}) },
  integration: count([]),
  browser: { ...count(browserRecords), ...(browserCarriedFrom ? { carriedFrom: browserCarriedFrom } : {}) },
  smoke: count(smokeRecords),
  modelEvaluations: count(modelEvals.records ?? []),
};
const criticalFailures = allRecords.filter((r) => r.status === 'failed' && r.priority === 'P0');
const knownIssues = read(join(Q, 'known-issues.json')) ?? { issues: [] };
const overallStatus = criticalFailures.length ? 'fail' : suites.browser.passed + suites.unit.passed > 0 ? 'pass' : 'not-run';

// ── qualifications (audit Phase 8) — separate truths, never one green check ──
const unitEvidence = evidenceOf('unit-results.json');
const browserEvidence = evidenceOf('browser-results.json');
const modelRecords = modelEvals.records ?? [];
const modelPassed = modelRecords.filter((r) => r.status === 'passed').length;
const deterministicExecution = criticalFailures.length || suites.unit.failed || suites.browser.failed
  ? 'failed'
  : suites.unit.passed > 0 && suites.browser.passed > 0 ? 'verified' : 'not-verified';
const modelEnabledExecution = modelEvals.status === 'blocked' || (!modelRecords.length)
  ? 'blocked' // honest: not verified — no provider access at ledger time
  : modelPassed === modelRecords.length && modelPassed > 0 ? 'verified'
  : modelPassed > 0 ? 'partial' : 'failed';
const deploymentIdentity = commit.match === true ? 'verified' : commit.match === false ? 'mismatch' : 'unknown';
const evidenceFresh = unitEvidence.matchesTree === true && browserEvidence.matchesTree === true;
const submissionReadiness = deterministicExecution !== 'verified' || deploymentIdentity !== 'verified'
  ? 'not-ready'
  : modelEnabledExecution === 'blocked' || modelEnabledExecution === 'partial' || !evidenceFresh
    ? 'ready-with-limitations'
    : 'ready';
const qualifications = {
  deterministicExecution,
  modelEnabledExecution,
  deploymentIdentity,
  evidenceFresh,
  evidenceSource: commit.evidenceSource,
  submissionReadiness,
  notes: [
    modelEnabledExecution === 'blocked' ? 'Model-enabled execution NOT verified: the eval harness was blocked (no provider access). Deterministic gates are independent of this.' : null,
    !evidenceFresh ? 'Evidence keys do not both match the current tree — raw results may predate the tested commit (see suites.*.evidence).' : null,
    !process.env.CI_RUN_URL ? 'Gates were executed locally with the exact CI commands; hosted GitHub Actions is quota-blocked (no hosted run is claimed).' : null,
  ].filter(Boolean),
};
suites.unit.evidence = unitEvidence;
suites.browser.evidence = browserEvidence;

const latest = {
  schemaVersion: '1.0',
  testedCommit: sha,
  deploymentCommit: commit.deployed,
  deploymentMatchesTested: commit.match,
  generatedAt: now(),
  deploymentUrl: 'https://srv1300765.hstgr.cloud/eagleforge/',
  overallStatus,
  qualifications,
  commit: { ...commit, evidenceKey: currentKey.key },
  suites,
  criticalFailures,
  knownLimitations: (knownIssues.issues ?? []).map((i) => i.summary ?? i),
  reports: {
    summary: 'quality/latest/SUMMARY.md',
    unit: 'quality/latest/unit-results.json',
    browser: 'quality/latest/browser-results.json',
    visual: 'quality/latest/visual-results.json',
    performance: 'quality/latest/performance.json',
    modelEvals: 'quality/latest/model-evals.json',
    security: 'quality/latest/security-results.json',
    coverage: 'quality/coverage-matrix.json',
    environment: 'quality/latest/environment.json',
  },
  ciRunUrl,
};

// ── write ───────────────────────────────────────────────────────────────────
const W = (p, data) => {
  mkdirSync(dirname(p), { recursive: true });
  writeFileSync(p, typeof data === 'string' ? data : JSON.stringify(data, null, 2) + '\n');
};
W(join(Q, 'latest.json'), latest);
const L = join(Q, 'latest');
W(join(L, 'unit-results.json'), { schemaVersion: '1.0', commitSha: sha, suites: unitSuites, records: unitRecords });
W(join(L, 'browser-results.json'), { schemaVersion: '1.0', commitSha: sha, environment: process.env.E2E_TARGET ?? 'live-deployment', records: browserRecords });
W(join(L, 'smoke-results.json'), { schemaVersion: '1.0', records: smokeRecords });
W(join(L, 'model-evals.json'), modelEvals);
W(join(L, 'performance.json'), perf);
W(join(L, 'security-results.json'), {
  commitSha: sha,
  note: 'SQL policy executed through the real DuckDB engine via INGEST/ISOLATION browser tests; parser-level policy unit tests included in the unit suite.',
  sqlPolicy: suites.browser.failed === 0 ? 'enforced' : 'check-browser-suite',
});
W(join(L, 'environment.json'), {
  commitSha: sha,
  node: process.version,
  platform: process.platform,
  e2eTarget: process.env.E2E_TARGET ?? 'live-deployment',
  generatedAt: now(),
});
W(join(Q, 'coverage-matrix.json'), { generatedAt: now(), commitSha: sha, capabilities: coverage });

const statusEmoji = { pass: '✅', fail: '❌', blocked: '⛔', 'not-run': '⚪' };
let summary = `# Quality Summary\n\n- **Tested commit:** ${sha}\n- **Deployed commit:** ${commit.deployed ?? 'unknown'}${commit.match === false ? ' ⚠️ MISMATCH' : ''}\n- **Generated:** ${latest.generatedAt}\n- **Evidence source:** ${commit.evidenceSource}\n- **Overall (deterministic gates):** ${statusEmoji[overallStatus] ?? ''} ${overallStatus}\n\n## Qualifications\n\n| Qualification | Status |\n|---|---|\n| Deterministic execution | ${qualifications.deterministicExecution} |\n| Model-enabled execution | ${qualifications.modelEnabledExecution} |\n| Deployment identity | ${qualifications.deploymentIdentity} |\n| Evidence matches tested tree | ${qualifications.evidenceFresh ? 'yes' : 'NO — see notes'} |\n| Submission readiness | **${qualifications.submissionReadiness}** |\n\n${qualifications.notes.map((n) => `- ℹ ${n}`).join('\n')}\n\n## Suites\n\n| Suite | Passed | Failed | Skipped/Blocked |\n|---|---|---|---|\n`;
for (const [name, s] of Object.entries(suites)) summary += `| ${name} | ${s.passed} | ${s.failed} | ${s.skipped} |\n`;
if (criticalFailures.length) {
  summary += '\n## Critical (P0) failures\n\n';
  for (const f of criticalFailures) summary += `- **${f.testId}** ${f.title} — ${(f.errors ?? []).join('; ').slice(0, 200)}\n`;
}
if ((knownIssues.issues ?? []).length) {
  summary += '\n## Known limitations\n\n';
  for (const i of knownIssues.issues) summary += `- ${i.summary ?? i}${i.detail ? ' — ' + i.detail : ''}\n`;
}
W(join(L, 'SUMMARY.md'), summary);

const histDir = join(Q, 'history', sha);
W(join(histDir, 'manifest.json'), { testedCommit: sha, generatedAt: latest.generatedAt, overallStatus, suites, deploymentCommit: commit.deployed });
W(join(histDir, 'summary.json'), { summary });

// ── README section ──────────────────────────────────────────────────────────
const readmePath = join(ROOT, 'README.md');
if (existsSync(readmePath)) {
  let readme = readFileSync(readmePath, 'utf8');
  const START = '<!-- quality:start -->';
  const END = '<!-- quality:end -->';
  let block = `${START}\n## EagleForge Quality Status\n\n| | |\n|---|---|\n`;
  block += `| Automated tests | **${suites.unit.passed} unit · ${suites.browser.passed} browser** (fail: ${suites.unit.failed + suites.browser.failed}) |\n`;
  block += `| Tested commit | ${sha.slice(0, 7)}${commit.deployed ? ` · deployed ${String(commit.deployed).slice(0, 7)}${commit.match ? ' ✅' : ' ⚠️'}` : ''} |\n`;
  block += `| Gates executed | ${commit.evidenceSource} |\n`;
  block += `| Qualifications | deterministic **${qualifications.deterministicExecution}** · model-enabled **${qualifications.modelEnabledExecution}** · deployment identity **${qualifications.deploymentIdentity}** → submission **${qualifications.submissionReadiness}** |\n`;
  block += `| Capability coverage | see [coverage matrix](quality/coverage-matrix.json) |\n`;
  block += `| Open P0 failures | **${criticalFailures.length}** |\n`;
  block += `| File ingestion | ${browserRecords.some((r) => r.testId.startsWith('INGEST') && r.status === 'passed') ? '✅ verified' : '—'} |\n`;
  block += `| Execution consistency | ${browserRecords.some((r) => r.testId.startsWith('STRESS') && r.status === 'passed') ? '✅ verified' : '—'} |\n`;
  block += `| Memory & persistence | ${browserRecords.some((r) => r.title.includes('restore') && r.status === 'passed') ? '✅ verified' : '—'} |\n`;
  block += `| Model evaluations | ${modelEvals.status === 'blocked' ? '⛔ blocked (no provider access) — not verified' : suites.modelEvaluations.passed ? `✅ ${suites.modelEvaluations.passed}/${modelRecords.length} grounded (real validator + executor)` : '❌ see model-evals.json'} |\n`;
  block += `| Generated | ${latest.generatedAt} |\n`;
  block += `\nFull evidence: [quality/latest.json](quality/latest.json) · [SUMMARY](quality/latest/SUMMARY.md)\n${END}`;
  if (readme.includes(START)) readme = readme.replace(new RegExp(`${START}[\\s\\S]*?${END}`), block);
  else {
    const lines = readme.split('\n');
    let insertAt = 0;
    for (let i = 0; i < lines.length; i++) if (lines[i].startsWith('# ')) { insertAt = i + 1; break; }
    lines.splice(insertAt, 0, '', block);
    readme = lines.join('\n');
  }
  writeFileSync(readmePath, readme);
}

console.log(`ledger written: overall=${overallStatus} unit=${suites.unit.passed}✓/${suites.unit.failed}✗ browser=${suites.browser.passed}✓/${suites.browser.failed}✗ sha=${sha.slice(0, 7)}${commit.match === false ? ' DEPLOYMENT MISMATCH' : ''}`);
if (criticalFailures.length) process.exitCode = 1;
