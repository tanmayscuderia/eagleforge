/**
 * Fireworks model-eval harness entry (audit Phase 7 — GROUNDED edition).
 *
 * 1. Probes the deployment proxy (zero tokens): no server-side key → records
 *    BLOCKED honestly and exits 0 (blocked ≠ failed, and never "passed").
 * 2. With access, spawns apps/web/eval/model-evals.live.test.ts — the REAL
 *    product path (intelligence-router → validateComposition → repair →
 *    PlanExecutor) against the configured model, with ground-truth numbers
 *    (25.97% @12%, 20.55% @18%) and token/latency/served-model attribution.
 *
 * Nothing here checks "JSON has a plan key" — the old superficial pass
 * condition is gone. Evidence lands in quality/raw/model-evals.json.
 */
import { writeFileSync, mkdirSync, readFileSync, existsSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { execSync, spawnSync } from 'node:child_process';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const RAW = join(ROOT, 'quality', 'raw');
mkdirSync(RAW, { recursive: true });
const tested = (process.env.GITHUB_SHA || execSync('git rev-parse HEAD', { cwd: ROOT }).toString().trim()).trim();
const API = process.env.EVAL_API_URL ?? 'https://srv1300765.hstgr.cloud/eagleforge/api';
const MODEL = process.env.EVAL_MODEL ?? 'deepseek-v4p1-flash-1214';
const TITLES = { A: 'bare model composition', B: 'composition contract', C: 'context retrieval', D: 'registry + DAG rules', E: 'verified + real repair', F: 'two-phase routing' };

let probe;
try {
  const res = await fetch(`${API}/fw/v1/models`, { signal: AbortSignal.timeout(15_000) });
  probe = res.ok ? 'available' : `HTTP ${res.status}`;
} catch (e) {
  probe = (e instanceof Error ? e.message : String(e)).slice(0, 120);
}

if (probe !== 'available') {
  const reason = `BLOCKED: deployment proxy not serving models (${probe}) — server-side Fireworks key missing or network unreachable. Recorded as blocked, never as passed.`;
  const now = new Date().toISOString();
  const records = Object.keys(TITLES).map((id) => ({ testId: 'MODEL-EVAL-' + id, category: 'model-eval', title: TITLES[id], priority: 'P1', status: 'blocked', commitSha: tested, environment: 'live-deployment', model: MODEL, latencyMs: 0, usage: null, servedModel: null, errors: [reason], startedAt: now, completedAt: now }));
  writeFileSync(join(RAW, 'model-evals.json'), JSON.stringify({ status: 'blocked', harness: 'grounded (real validator + executor)', reason, records }, null, 2));
  console.log(reason);
  process.exit(0);
}

console.log(`model evals: ${API} is serving — running the grounded harness with ${MODEL}…`);
const run = spawnSync('pnpm', ['--filter', '@eagle/web', 'exec', 'vitest', 'run', '--config', 'vitest.eval.config.ts', 'eval/'], {
  cwd: ROOT,
  stdio: 'inherit',
  env: { ...process.env, EVAL_LIVE: '1', EVAL_API_URL: API, EVAL_MODEL: MODEL, EVAL_FAST_MODEL: process.env.EVAL_FAST_MODEL ?? '' },
});
const code = run.status ?? 1;
if (code !== 0) {
  // the harness itself failed (nothing validated, or an exception) — never paper over it
  const file = join(RAW, 'model-evals.json');
  try {
    if (existsSync(file)) {
      const prev = JSON.parse(readFileSync(file, 'utf8'));
      if (prev.commitSha === tested && prev.status !== 'measured') {
        writeFileSync(file, JSON.stringify({ ...prev, status: 'measured-failed' }, null, 2));
      }
    }
  } catch { /* no partial output — leave whatever exists untouched */ }
  console.error(`model evals: harness exited ${code} — see the vitest output above`);
}
process.exit(code);

