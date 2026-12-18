#!/usr/bin/env node
/**
 * JellyKit JIT host builder (EagleForge ⇄ EagleKit bridge).
 *
 * When the sibling EagleKit repo is present (../eaglekit), this bundles every
 * tool whose logic.ts exports the standard `calculate(input) → Readout`
 * contract into lazy per-category host modules (public/jellykit/hosts/<cat>.mjs)
 * plus hosts/index.json listing the headless-executable slugs. Build-time
 * allowlist: the model never sees URLs and never picks modules.
 *
 * Without the sibling repo (CI), it degrades honestly: emits meta.mjs from the
 * shipped catalog so all 845 tools still register as retrieval vocabulary,
 * none headless-executable — exactly the pre-JIT state, never fake.
 *
 * Run: node scripts/build-jellykit-hosts.mjs   (from apps/web or repo root)
 */
import { existsSync, mkdirSync, readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const root = resolve(here, '..');
const web = join(root, 'apps', 'web');
const webRequire = createRequire(join(web, 'package.json'));
const esbuild = (await import(webRequire.resolve('esbuild'))).default ?? (await import(webRequire.resolve('esbuild')));
const kit = resolve(root, '..', 'eaglekit');
const toolsDir = join(kit, 'src', 'tools');
const outDir = join(web, 'public', 'jellykit', 'hosts');

const alias = { '@': join(kit, 'src') };

function walkLogic(dir, acc = []) {
  for (const e of readdirSync(dir)) {
    const p = join(dir, e);
    if (statSync(p).isDirectory()) walkLogic(p, acc);
    else if (e === 'logic.ts') acc.push(p);
  }
  return acc;
}

const OUT = { categories: {}, skipped: [] };

if (existsSync(toolsDir)) {
  mkdirSync(outDir, { recursive: true });
  const categories = readdirSync(toolsDir).filter((c) => statSync(join(toolsDir, c)).isDirectory());
  const index = {};
  for (const cat of categories) {
    const logicFiles = walkLogic(join(toolsDir, cat));
    const entries = [];
    const slugs = [];
    const registry = [];
    for (const file of logicFiles) {
      const src = readFileSync(file, 'utf8');
      if (!/export function calculate\s*\(/.test(src)) continue; // uniform headless contract only
      const toolDir = dirname(file);
      const slug = toolDir.split(/[\\/]/).pop();
      const varSafe = slug.replace(/[^a-zA-Z0-9]/g, '_');
      const hasOptions = existsSync(join(toolDir, 'options.ts'));
      registry.push(`import { calculate as calc_${varSafe} } from '${file.replace(/\.ts$/, '')}';`);
      if (hasOptions) registry.push(`import { fields as fields_${varSafe} } from '${join(toolDir, 'options.ts').replace(/\.ts$/, '')}';`);
      registry.push(`REG['${slug}'] = { run: (input) => calc_${varSafe}(input), fields: ${hasOptions ? `fields_${varSafe}` : 'undefined'} };`);
      entries.push(varSafe);
      slugs.push(slug);
    }
    if (!entries.length) continue;
    const entry = join(root, '.jellykit-build', `entry-${cat}.mjs`);
    mkdirSync(dirname(entry), { recursive: true });
    writeFileSync(entry, `const REG = {};\n${registry.join('\n')}\nexport const TOOLS = REG;\nexport const SLUGS = ${JSON.stringify(slugs)};\n`);
    try {
      await esbuild.build({
        entryPoints: [entry],
        outfile: join(outDir, `${cat}.mjs`),
        bundle: true,
        format: 'esm',
        platform: 'browser',
        target: 'es2022',
        alias,
        minify: false,
        logLevel: 'silent',
        legalComments: 'none',
      });
      index[cat] = slugs;
      OUT.categories[cat] = slugs.length;
    } catch (e) {
      OUT.skipped.push({ category: cat, error: String(e).slice(0, 160) });
    }
  }
  writeFileSync(join(outDir, 'index.json'), JSON.stringify(index, null, 2));
  console.log(`[jellykit-jit] hosts: ${Object.keys(OUT.categories).length} categories · ${Object.values(OUT.categories).reduce((a, b) => a + b, 0)} headless tools`);
  if (OUT.skipped.length) console.log(`[jellykit-jit] skipped: ${JSON.stringify(OUT.skipped)}`);
} else {
  console.log('[jellykit-jit] sibling eaglekit repo not found — catalog-only registration (honest, no fake execution)');
}

// meta.mjs: ALWAYS emitted from the shipped catalog — all 845 tools register
// as vocabulary, whether or not hosts exist.
const catalogPath = join(web, 'public', 'catalog', 'jellykit.json');
const catalog = JSON.parse(readFileSync(catalogPath, 'utf8'));
const metaEntry = join(outDir, 'meta.mjs');
mkdirSync(outDir, { recursive: true });
writeFileSync(metaEntry, `export const TOOLS = ${JSON.stringify(catalog.tools)};\n`);
console.log(`[jellykit-jit] meta: ${catalog.tools.length} tools from the catalog`);
