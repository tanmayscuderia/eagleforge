#!/usr/bin/env node
/**
 * JellyKit JIT host builder v2 (EagleForge ⇄ EagleKit bridge).
 *
 * When the sibling EagleKit repo is present (../eaglekit), this bundles every
 * tool whose logic.ts speaks one of the headless contracts into lazy
 * per-category host modules (public/jellykit/hosts/<cat>.mjs) plus
 * hosts/index.json naming the executable slugs and their contract:
 *
 *   calculate(input) → Readout            (54 tools)
 *   convert(text, options [, optional])   (16 text converters)
 *   convert(file, options [, optional])   (file converters, e.g. encrypt-file)
 *   run(text, options [, optional])       (text tools)
 *
 * Everything else stays honestly non-headless: it still registers (meta.mjs,
 * from the enriched catalog) and runs inside the embedded EagleKit app, but
 * execute says so instead of faking a result. Build-time allowlist: the model
 * never sees URLs and never picks modules.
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

/** Parameter list of `export ... function NAME(...)`, split on top-level commas. */
function functionParams(src, name) {
  const match = src.match(new RegExp(`\\bexport\\s+(?:async\\s+)?function\\s+${name}\\s*\\(([^)]*)\\)`, 's'));
  if (!match) return null;
  const parts = [];
  let depth = 0;
  let current = '';
  for (const ch of match[1]) {
    if (ch === '(' || ch === '<' || ch === '[' || ch === '{') depth += 1;
    if (ch === ')' || ch === '>' || ch === ']' || ch === '}') depth -= 1;
    if (ch === ',' && depth === 0) {
      parts.push(current.trim());
      current = '';
    } else current += ch;
  }
  if (current.trim()) parts.push(current.trim());
  return parts;
}

function paramOptional(param) {
  return /\?\s*:/.test(param) || /=/.test(param);
}

/**
 * Which headless contract this logic.ts speaks:
 *   { contract: 'calculate', io: 'options' } — calculate(input) → Readout
 *   { contract: 'convert', io: 'text' }      — convert(text, options)
 *   { contract: 'convert', io: 'file' }      — convert(file, options, ctx?)
 *   { contract: 'run', io: 'text' }          — run(text, options)
 *   null — domain-specific or UI-only; the embed runs it, not us.
 */
function detectContract(src) {
  if (/\bexport\s+(?:async\s+)?function\s+calculate\s*\(/.test(src)) return { contract: 'calculate', io: 'options' };
  const convertParams = functionParams(src, 'convert');
  if (convertParams && convertParams.length >= 2 && convertParams.slice(2).every(paramOptional)) {
    const io = /file|blob|named|bytes/i.test(convertParams[0] ?? '') ? 'file' : 'text';
    return { contract: 'convert', io };
  }
  const runParams = functionParams(src, 'run');
  if (runParams && runParams.length >= 2 && runParams.slice(2).every(paramOptional)) {
    const io = /file|blob|named|bytes/i.test(runParams[0] ?? '') ? 'file' : 'text';
    return { contract: 'run', io };
  }
  return null;
}

const OUT = { categories: {}, skipped: [], byContract: {} };

if (existsSync(toolsDir)) {
  mkdirSync(outDir, { recursive: true });
  const categories = readdirSync(toolsDir).filter((c) => statSync(join(toolsDir, c)).isDirectory());
  const index = {};
  for (const cat of categories) {
    const logicFiles = walkLogic(join(toolsDir, cat));
    const entries = [];
    const registry = [];
    const meta = {};
    for (const file of logicFiles) {
      const src = readFileSync(file, 'utf8');
      const detected = detectContract(src);
      if (!detected) continue; // domain logic: embedding runs it, we never fake it
      const { contract, io } = detected;
      const toolDir = dirname(file);
      const slug = toolDir.split(/[\\/]/).pop();
      const varSafe = slug.replace(/[^a-zA-Z0-9]/g, '_');
      const hasOptions = existsSync(join(toolDir, 'options.ts'));
      const fn = contract === 'calculate' ? 'calculate' : contract;
      registry.push(`import { ${fn} as impl_${varSafe} } from '${file.replace(/\.ts$/, '')}';`);
      if (hasOptions) registry.push(`import { fields as fields_${varSafe} } from '${join(toolDir, 'options.ts').replace(/\\.ts$/, '')}';`);
      // One uniform shape per entry: call(args, ctx). `args` carries text or
      // file plus the coerced options; `ctx` carries the abort signal.
      if (contract === 'calculate') {
        registry.push(`REG['${slug}'] = { contract: 'calculate', io: 'options', call: (args) => impl_${varSafe}(args), fields: ${hasOptions ? `fields_${varSafe}` : 'undefined'} };`);
      } else if (io === 'file') {
        registry.push(`REG['${slug}'] = { contract: '${contract}', io: 'file', call: (args, ctx) => impl_${varSafe}(args.file, args, { signal: ctx.signal }), fields: ${hasOptions ? `fields_${varSafe}` : 'undefined'} };`);
      } else {
        registry.push(`REG['${slug}'] = { contract: '${contract}', io: 'text', call: (args) => impl_${varSafe}(args.text, args), fields: ${hasOptions ? `fields_${varSafe}` : 'undefined'} };`);
      }
      entries.push(varSafe);
      meta[slug] = { contract, io };
      OUT.byContract[contract] = (OUT.byContract[contract] ?? 0) + 1;
    }
    if (!entries.length) continue;
    const entry = join(root, '.jellykit-build', `entry-${cat}.mjs`);
    mkdirSync(dirname(entry), { recursive: true });
    writeFileSync(entry, `const REG = {};\n${registry.join('\n')}\nexport const TOOLS = REG;\n`);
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
      index[cat] = { tools: meta };
      OUT.categories[cat] = Object.keys(meta).length;
    } catch (e) {
      OUT.skipped.push({ category: cat, error: String(e).slice(0, 160) });
    }
  }
  writeFileSync(join(outDir, 'index.json'), JSON.stringify(index, null, 2));
  const total = Object.values(OUT.categories).reduce((a, b) => a + b, 0);
  console.log(`[jellykit-jit] hosts: ${Object.keys(OUT.categories).length} categories · ${total} headless tools · ${JSON.stringify(OUT.byContract)}`);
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
