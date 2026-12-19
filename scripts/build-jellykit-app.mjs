#!/usr/bin/env node
/**
 * Builds the EagleKit app export and installs it as the kit embed surface.
 *
 * The sibling EagleKit repo (../eaglekit) is a static-export Next.js app. With
 * KIT_BASE_PATH set, its build emits pages under the EagleForge URL space, and
 * this script copies the export into apps/web/public/jellykit/app/ — the exact
 * path runKitTool() probes and iframes. Same origin by construction, so the
 * postMessage bridge's origin checks pass without any CORS wiring.
 *
 * The export is a generated artifact (gitignored): CI and fresh checkouts ship
 * without it, and every kit embed run then fails honestly with E_KIT_ABSENT
 * while the headless host tools keep working. Deploy runs this before the web
 * build when the sibling repo is present.
 *
 * Run: node scripts/build-jellykit-app.mjs   (from apps/web or repo root)
 */
import { spawnSync } from 'node:child_process';
import { cpSync, existsSync, readdirSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const scriptDir = dirname(fileURLToPath(import.meta.url));
const root = resolve(scriptDir, '..');
const kitRepo = resolve(root, '../eaglekit');
const kitOut = join(kitRepo, 'out');
const dest = join(root, 'apps/web/public/jellykit/app');

if (!existsSync(join(kitRepo, 'package.json'))) {
  console.log('[jellykit-app] sibling eaglekit repo not found — skipping the app export (embed runs will say E_KIT_ABSENT; headless hosts unaffected)');
  process.exit(0);
}

// The kit page must live at the address the web app probes: vite base is
// /eagleforge/, so the app sits at /eagleforge/jellykit/app/.
const basePath = process.env.KIT_BASE_PATH ?? '/eagleforge/jellykit/app';

console.log(`[jellykit-app] building eaglekit (basePath ${basePath})…`);
const build = spawnSync('pnpm', ['exec', 'next', 'build'], {
  cwd: kitRepo,
  env: {
    ...process.env,
    KIT_BASE_PATH: basePath,
    NODE_ENV: 'production',
    // Next's in-process typecheck OOMs on the default ~2GB heap: give the
    // build 6GB (8GB box), preserving any caller-set NODE_OPTIONS.
    NODE_OPTIONS: [process.env.NODE_OPTIONS, '--max-old-space-size=6144']
      .filter(Boolean)
      .join(' '),
  },
  stdio: 'inherit',
  shell: process.platform === 'win32',
});
if (build.status !== 0) {
  console.error(`[jellykit-app] eaglekit build failed (exit ${build.status}) — leaving any previous export in place`);
  process.exit(build.status ?? 1);
}
if (!existsSync(kitOut)) {
  console.error('[jellykit-app] build produced no out/ directory — nothing to install');
  process.exit(1);
}

rmSync(dest, { recursive: true, force: true });
cpSync(kitOut, dest, { recursive: true });
// Marker file — availability probes read THIS, never the directory root
// (SPA fallback servers answer missing paths with 200 + index.html, which
// once fooled the probe into a 60s iframe timeout).
writeFileSync(
  join(dest, 'kit-export.json'),
  JSON.stringify({ kitExport: true, generatedAt: new Date().toISOString(), basePath: basePath }, null, 2),
);
const files = (function count(dir) {
  let n = 0;
  for (const e of readdirSafe(dir)) {
    const p = join(dir, e);
    n += statSync(p).isDirectory() ? count(p) : 1;
  }
  return n;
})(dest);
console.log(`[jellykit-app] installed ${files} files → ${dest.replace(root, '')} (same origin as the web app)`);

function readdirSafe(dir) {
  try {
    return readdirSync(dir);
  } catch {
    return [];
  }
}
