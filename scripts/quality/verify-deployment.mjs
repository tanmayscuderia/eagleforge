/** Fetches the live deployment identity and records tested-vs-deployed SHA match. */
import { writeFileSync, mkdirSync } from 'node:fs';
import { execSync } from 'node:child_process';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const RAW = join(dirname(fileURLToPath(import.meta.url)), '..', '..', 'quality', 'raw');
const URL_TO_CHECK = 'https://srv1300765.hstgr.cloud/eagleforge/version.json';
const tested = (process.env.GITHUB_SHA || execSync('git rev-parse HEAD').toString().trim()).trim();

mkdirSync(RAW, { recursive: true });
let record;
try {
  const res = await fetch(URL_TO_CHECK + '?t=' + Date.now(), { cache: 'no-store' });
  if (!res.ok) throw new Error('version.json HTTP ' + res.status);
  const v = await res.json();
  const deployed = (v.commit ?? 'unknown').trim();
  record = { checkedUrl: URL_TO_CHECK, commit: deployed, builtAt: v.builtAt ?? null, testedCommit: tested, match: deployed === tested, checkedAt: new Date().toISOString() };
  console.log(`deployment: ${deployed.slice(0, 7)} vs tested ${tested.slice(0, 7)} → ${record.match ? 'MATCH' : 'MISMATCH'}`);
  if (!record.match && record.commit) process.exitCode = 1; // reachable but different SHA — blocks
  // unreachable from the runner (host firewall) → recorded honestly, not a failure
} catch (e) {
  record = { checkedUrl: URL_TO_CHECK, commit: null, testedCommit: tested, match: false, error: String(e).slice(0, 200), checkedAt: new Date().toISOString() };
  console.error('deployment check FAILED:', String(e).slice(0, 200));
  process.exitCode = 1;
}
writeFileSync(join(RAW, 'deployment.json'), JSON.stringify(record, null, 2));
