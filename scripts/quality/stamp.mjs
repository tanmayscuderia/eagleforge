/**
 * Stamp raw runner output with the evidence key of the tree it ran on.
 *   node scripts/quality/stamp.mjs quality/raw/unit-results.json [more.raw…]
 * Call it right after every gate (CI and local) — the ledger refuses to treat
 * unstamped or mismatched evidence as "verified for this commit".
 */
import { writeFileSync, statSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { evidenceKey } from './evidence-key.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const files = process.argv.slice(2);
if (!files.length) { console.error('usage: stamp.mjs <raw-file>…'); process.exit(2); }
const { key, sha, dirty } = evidenceKey(ROOT);
for (const f of files) {
  const p = join(ROOT, f);
  statSync(p); // must exist — never stamp a file that was not produced
  writeFileSync(`${p}.key`, JSON.stringify({ key, sha, dirty, at: new Date().toISOString(), source: process.env.CI_RUN_URL ? 'github-actions' : 'local' }, null, 2));
  console.log(`stamped ${f} ← ${sha.slice(0, 7)}${dirty ? ' (dirty tree)' : ''} key=${key}`);
}
