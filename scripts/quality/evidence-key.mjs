/**
 * Evidence key (audit Phase 8) — binds raw runner output to the exact code it
 * ran on. A stale raw file can no longer be silently attributed to a newly
 * modified commit: the ledger compares the stamped key with the current tree.
 *
 * key = sha256( tracked blob ids at HEAD · working-tree diff · untracked file
 * names + contents ) over everything EXCEPT evidence itself (`quality/`, the
 * auto-generated README quality block, `llms.txt`). Excluding evidence means a
 * ledger-only commit keeps the same key — the ledger can never invalidate the
 * evidence it publishes — while ANY code/doc change produces a new key.
 */
import { createHash } from 'node:crypto';
import { execSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

const EVIDENCE_PATHS = ['quality/', 'README.md', 'llms.txt'];
const EXCLUDE = '":(exclude)quality" ":(exclude)README.md" ":(exclude)llms.txt"';
const isEvidence = (p) => EVIDENCE_PATHS.some((e) => p === e || p.startsWith(e));

const git = (root, args) => {
  try { return execSync(`git ${args}`, { cwd: root, maxBuffer: 64 * 1024 * 1024 }).toString('utf8'); } catch { return ''; }
};

export function evidenceKey(root) {
  const sha = git(root, 'rev-parse HEAD').trim();
  // tracked content at HEAD, minus evidence paths (ls-tree has no exclude magic — filter here)
  const tree = git(root, 'ls-tree -r HEAD')
    .split('\n')
    .filter(Boolean)
    .filter((line) => !isEvidence(line.split('\t')[1] ?? ''))
    .join('\n');
  const diff = git(root, `diff HEAD -- . ${EXCLUDE}`);
  const untracked = git(root, `ls-files --others --exclude-standard -- . ${EXCLUDE}`);
  const h = createHash('sha256').update(tree).update('\0diff\0').update(diff).update('\0untracked\0').update(untracked);
  for (const f of untracked.split('\n').filter(Boolean)) {
    try { h.update(`\0file\0${f}\0`); h.update(readFileSync(join(root, f)).subarray(0, 4 * 1024 * 1024)); } catch { /* unreadable — name only */ }
  }
  return { key: h.digest('hex').slice(0, 16), sha, dirty: diff.trim().length > 0 || untracked.trim().length > 0 };
}
