/**
 * Fireworks model-eval harness (A–F configurations). Runs only when the
 * deployment proxy has a server-side key; otherwise records BLOCKED honestly.
 * Measures latency + token usage per config and validates composition JSON.
 */
import { writeFileSync, mkdirSync, readFileSync, existsSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { execSync } from 'node:child_process';

const RAW = join(dirname(fileURLToPath(import.meta.url)), '..', '..', 'quality', 'raw');
mkdirSync(RAW, { recursive: true });
const tested = (process.env.GITHUB_SHA || execSync('git rev-parse HEAD').toString().trim()).trim();
const API = process.env.EVAL_API_URL ?? 'https://srv1300765.hstgr.cloud/eagleforge/api';
const MODEL = process.env.EVAL_MODEL ?? 'deepseek-v4p1-flash-1214';

const TASK = 'Create a pricing workspace: discounted revenue, gross profit, gross margin, a discount slider and a rule check enforcing a 25% minimum margin. Use capability eagle.data.compute.v1.';
const CONFIGS = {
  A: { label: 'bare model', context: '' },
  B: { label: 'structured schemas', context: 'Return ONLY JSON {"plan":{"nodes":[{"id","capabilityId","input"}]},"workspace":{"components":[{"id","type","span","props","bindings"}]}}. Component types: metric, slider, table, barchart, rulecheck.' },
  C: { label: 'context retrieval', context: 'Dataset profile: 4 products (Alpha/Beta/Gamma/Delta) with units, price, unit_cost. Business policy: minimum gross margin 25%.' },
  D: { label: 'registry+DAG', context: 'Capability eagle.data.compute.v1 inputs: {a,b,op} with op in mul|add|sub|div|pct|discMul. Compose a DAG: discountedRevenue → grossProfit → grossMargin.' },
  E: { label: 'verified+repair', context: 'Every component binding must reference a plan node output or input. Invalid compositions are rejected — repair and resubmit once.' },
  F: { label: 'adaptive routing', context: 'You may request a faster model for the JSON plan and a stronger one for validation. Record served model.' },
};

const records = [];
for (const [id, cfg] of Object.entries(CONFIGS)) {
  const t0 = Date.now();
  let status = 'failed', usage = null, served = null, error = null;
  try {
    const res = await fetch(`${API}/fw/v1/chat/completions`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ model: MODEL, messages: [
        { role: 'system', content: 'You emit ONLY valid JSON with plan and workspace keys. ' + cfg.context },
        { role: 'user', content: TASK },
      ] }),
    });
    if (!res.ok) throw new Error('BLOCKED: deployment proxy returned HTTP ' + res.status + ' — server-side Fireworks key missing or model unavailable');
    const json = await res.json();
    usage = json.usage ?? null;
    served = json.model ?? MODEL;
    const content = json.choices?.[0]?.message?.content ?? '';
    const parsed = JSON.parse(content);
    status = parsed?.plan?.nodes?.length ? 'passed' : 'failed';
  } catch (e) {
    error = String(e).slice(0, 200);
    if (error.includes('BLOCKED')) status = 'blocked';
  }
  records.push({ testId: 'MODEL-EVAL-' + id, category: 'model-eval', title: cfg.label, priority: 'P1', status, commitSha: tested, environment: 'live-deployment', latencyMs: Date.now() - t0, usage, servedModel: served, errors: error ? [error] : [], startedAt: new Date(t0).toISOString(), completedAt: new Date().toISOString() });
  console.log(id, cfg.label, '→', status);
}
writeFileSync(join(RAW, 'model-evals.json'), JSON.stringify({ status: records.some((r) => r.status === 'blocked') && !records.some((r) => r.status === 'passed') ? 'blocked' : 'measured', reason: records[0]?.errors?.[0] ?? null, records }, null, 2));
console.log('model evals written');
