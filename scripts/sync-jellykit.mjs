#!/usr/bin/env node
/**
 * Syncs ALL EagleKit build artifacts in one pass — the moving-sibling-repo
 * antidote. The kit repo is developed in parallel; catalog, hosts and the
 * app export are build-time snapshots, and mixing snapshots from different
 * moments is how tools go missing. One command, one consistent world:
 *
 *   node scripts/sync-jellykit.mjs          # catalog + hosts (committed)
 *   node scripts/sync-jellykit.mjs --app    # + the app export (gitignored)
 *
 * Deploy runs this instead of the individual scripts.
 */
import { spawnSync } from 'node:child_process';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const withApp = process.argv.includes('--app');

const steps = [
  ['catalog', 'scripts/build-jellykit-catalog.mjs'],
  ['hosts', 'scripts/build-jellykit-hosts.mjs'],
  ...(withApp ? [['app export', 'scripts/build-jellykit-app.mjs']] : []),
];

for (const [name, script] of steps) {
  console.log(`── jellykit ${name}`);
  const r = spawnSync(process.execPath, [resolve(root, script)], { stdio: 'inherit', cwd: root });
  if (r.status !== 0) {
    console.error(`[sync-jellykit] ${name} step failed (exit ${r.status})`);
    process.exit(r.status ?? 1);
  }
}
console.log(`[sync-jellykit] done — catalog, hosts${withApp ? ', app export' : ''} from one snapshot${withApp ? '' : ' (add --app to rebuild the export)'}`);
