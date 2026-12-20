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
const MODEL = process.env.EVAL_MODEL ?? 'glm-5p3-flash'; // the GLM-first orchestration lane (packages/intelligence-router)
const TITLES = { A: 'bare model composition', B: 'composition contract', C: 'context retrieval', D: 'registry + DAG rules', E: 'verified + real repair', F: 'two-phase routing' };

let probe;
/**
 * Optional BYOK for the eval run (the deployment has no server key yet):
 * `EVAL_FIREWORKS_KEY` / `FIREWORKS_API_KEY` in the environment, or
 * `FIREWORKS_API_KEY=` in a GITIGNORED apps/api/.env.local. The key is sent
 * ONLY as a bearer to the probe and to the harness — never printed, never
 * written to any record. Once the VPS container holds FIREWORKS_API_KEY the
 * server-held path answers and none of this is needed.
 */
const DOTENV = join(ROOT, 'apps', 'api', '.env.local');
function byokKey() {
  for (const v of [process.env.EVAL_FIREWORKS_KEY, process.env.FIREWORKS_API_KEY]) {
    if (v && v.trim()) return v.trim();
  }
  try {
    if (!existsSync(DOTENV)) return undefined;
    const line = readFileSync(DOTENV, 'utf8').split(/\r?\n/).find((l) => /^FIREWORKS_API_KEY=/.test(l));
    if (!line) return undefined;
    return line.slice(line.indexOf('=') + 1).trim().replace(/^["']|["']$/g, '') || undefined;
  } catch {
    return undefined;
  }
}
const BYOK = byokKey();
/** Zero-token probe. The SERVER-HELD path answers first — once the container carries
 *  FIREWORKS_API_KEY nothing local is needed; a BYOK bearer is the fallback only. */
async function probeModels(bearer) {
  try {
    const res = await fetch(`${API}/fw/v1/models`, { signal: AbortSignal.timeout(15_000), headers: bearer ? { authorization: `Bearer ${bearer}` } : undefined });
    return res.ok ? 'available' : `HTTP ${res.status}`;
  } catch (e) {
    return (e instanceof Error ? e.message : String(e)).slice(0, 120);
  }
}
probe = await probeModels(undefined);
let access = probe === 'available' ? 'server' : null;
if (!access && BYOK) {
  probe = await probeModels(BYOK);
  if (probe === 'available') access = 'byok';
}

if (!access) {
  const hint = BYOK
    ? 'neither the deployment\'s server-held key nor the supplied BYOK key was accepted by the proxy (or the network is unreachable)'
    : 'no server-side Fireworks key and no BYOK key supplied — set FIREWORKS_API_KEY on the VPS container, or put FIREWORKS_API_KEY=fw_… in the gitignored apps/api/.env.local (or export EVAL_FIREWORKS_KEY) and rerun';
  const reason = `BLOCKED: deployment proxy not serving models (${probe}) — ${hint}. Recorded as blocked, never as passed.`;
  const now = new Date().toISOString();
  const records = Object.keys(TITLES).map((id) => ({ testId: 'MODEL-EVAL-' + id, category: 'model-eval', title: TITLES[id], priority: 'P1', status: 'blocked', commitSha: tested, environment: 'live-deployment', model: MODEL, latencyMs: 0, usage: null, servedModel: null, errors: [reason], startedAt: now, completedAt: now }));
  writeFileSync(join(RAW, 'model-evals.json'), JSON.stringify({ status: 'blocked', harness: 'grounded (real validator + executor)', access: BYOK ? 'byok' : 'server', reason, records }, null, 2));
  console.log(reason);
  process.exit(0);
}

console.log(`model evals: ${API} is serving (${access === 'server' ? 'server-held key' : 'BYOK bearer'}) — running the grounded harness with ${MODEL}…`);
const run = spawnSync('pnpm', ['--filter', '@eagle/web', 'exec', 'vitest', 'run', '--config', 'vitest.eval.config.ts', 'eval/'], {
  cwd: ROOT,
  stdio: 'inherit',
  env: { ...process.env, EVAL_LIVE: '1', EVAL_API_URL: API, EVAL_MODEL: MODEL, EVAL_FAST_MODEL: process.env.EVAL_FAST_MODEL ?? 'glm-5p3-flash', EVAL_REPAIR_MODEL: process.env.EVAL_REPAIR_MODEL ?? 'glm-5p3', EVAL_FIREWORKS_KEY: access === 'byok' ? BYOK : '' },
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

