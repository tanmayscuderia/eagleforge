#!/usr/bin/env node
/**
 * JellyKit catalog + classification builder (EagleForge ⇄ EagleKit bridge).
 *
 * When the sibling EagleKit repo is present (../eaglekit), bundles its
 * generated registry (every tool's meta.ts — accepts, produces, related,
 * flags, presets) and writes:
 *
 *   apps/web/public/catalog/jellykit.json   the enriched catalog: the shipped
 *     shape (id/category/title/description/keywords) PLUS related/accepts/
 *     produces/shell/contract/heavy/preset — additive, old consumers keep
 *     working, new consumers get the connection graph.
 *
 *   apps/web/public/jellykit/classify.json  per-tool execution truth:
 *     contract (calculate|convert|run|domain|none), shell, converter mode,
 *     heavy — the JIT and the drop orchestrator read this, never guesses.
 *
 * Without the sibling repo (CI): keeps the shipped catalog as-is and writes
 * classify.json from it with contract 'unknown' — honest degradation, never
 * fake. Run: node scripts/build-jellykit-catalog.mjs
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync, rmSync } from 'node:fs';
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
const catalogPath = join(web, 'public', 'catalog', 'jellykit.json');
const classifyPath = join(web, 'public', 'jellykit', 'classify.json');
const bundlePath = join(root, '.jellykit-build', 'registry.mjs');

const SHELLS = ['CalculatorShell', 'FileConverterShell', 'TextTransformShell', 'GeneratorShell', 'InspectorShell', 'VisualShell'];

/** Which shell a tool's Tool.tsx renders, and how a converter combines. */
function detectShell(toolDir) {
  const toolFile = join(toolDir, 'Tool.tsx');
  if (!existsSync(toolFile)) return { shell: null, mode: null };
  const src = readFileSync(toolFile, 'utf8');
  const shell = SHELLS.find((name) => new RegExp(`<${name}[\\s/>]`).test(src)) ?? null;
  const mode = shell === 'FileConverterShell' && /mode\s*=\s*"combine"/.test(src) ? 'combine' : shell === 'FileConverterShell' ? 'each' : null;
  return { shell, mode };
}

/** The parameter list of a top-level `export function NAME(...)`: names, and whether extra ones are optional. */
function functionParams(src, name) {
  const match = src.match(new RegExp(`\\bexport\\s+(?:async\\s+)?function\\s+${name}\\s*\\(([^)]*)\\)`, 's'));
  if (!match) return null;
  const raw = match[1];
  // Split on top-level commas only (nested calls/generics stay together).
  const parts = [];
  let depth = 0;
  let current = '';
  for (const ch of raw) {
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

/** True when a parameter may be left out: optional (`?`) or defaulted (`=`). */
function paramOptional(param) {
  return /\?\s*:/.test(param) || /=/.test(param);
}

/**
 * The headless contract a logic.ts speaks, if any. `convert` counts only
 * when the extra parameters beyond (input, options) can be left out —
 * a required resolver function is wiring, not an option.
 */
function detectContract(toolDir) {
  const logicFile = join(toolDir, 'logic.ts');
  if (!existsSync(logicFile)) return { contract: 'none', io: null };
  const src = readFileSync(logicFile, 'utf8');
  if (/\bexport\s+(?:async\s+)?function\s+calculate\s*\(/.test(src)) return { contract: 'calculate', io: 'options' };
  const convertParams = functionParams(src, 'convert');
  if (convertParams && convertParams.length >= 2 && convertParams.slice(2).every(paramOptional)) {
    const first = convertParams[0] ?? '';
    const io = /file|blob|named|bytes/i.test(first) ? 'file' : 'text';
    return { contract: 'convert', io };
  }
  const runParams = functionParams(src, 'run');
  if (runParams && runParams.length >= 1 && runParams.slice(2).every(paramOptional)) {
    return { contract: 'run', io: /file|blob|named|bytes/i.test(runParams[0] ?? '') ? 'file' : 'text' };
  }
  return { contract: 'domain', io: null };
}

const OUT = { tools: 0, enriched: 0, contracts: {} };

if (existsSync(join(toolsDir, 'business'))) {
  // 1. Bundle the generated registry (plain data: metas + entries).
  mkdirSync(dirname(bundlePath), { recursive: true });
  await esbuild.build({
    entryPoints: [join(kit, 'src', 'generated', 'registry.ts')],
    outfile: bundlePath,
    bundle: true,
    format: 'esm',
    platform: 'node',
    target: 'node22',
    alias: { '@': join(kit, 'src') },
    minify: false,
    logLevel: 'silent',
    legalComments: 'none',
  });
  const { registryEntries } = await import(`${bundlePath}?v=${Date.now()}`);

  // 2. Classify every entry from the tree — the filesystem is the truth.
  const tools = [];
  const classify = {};
  for (const entry of registryEntries) {
    const { category, slug, meta, preset } = entry;
    const toolDir = join(toolsDir, category, slug);
    const { contract, io } = detectContract(toolDir);
    const { shell, mode } = detectShell(toolDir);
    const heavy = Boolean(meta.flags?.heavy);
    const related = (meta.related ?? [])
      .map((r) => {
        const parts = String(r).split('/');
        return parts.length === 2 ? `jellykit.${parts[0]}.${parts[1]}` : null;
      })
      .filter((id) => id !== null);
    const accepts = meta.accepts
      ? {
          kinds: meta.accepts.kinds ?? [],
          text: meta.accepts.text ?? [],
          minFiles: meta.accepts.minFiles ?? 1,
          maxFiles: meta.accepts.maxFiles ?? null,
          action: meta.accepts.action ?? null,
          prefersMany: Boolean(meta.accepts.prefersMany),
        }
      : null;
    const produces = meta.produces ? { kinds: meta.produces.kinds ?? [] } : null;

    tools.push({
      id: `jellykit.${category}.${slug}`,
      category,
      title: meta.title,
      description: meta.description,
      keywords: meta.keywords ?? [],
      related,
      accepts,
      produces,
      shell,
      contract,
      heavy,
      preset: preset ?? null,
    });
    classify[`jellykit.${category}.${slug}`] = { category, slug, contract, io: io ?? null, shell, mode, heavy, preset: preset ?? null };
    OUT.tools += 1;
    if (related.length || accepts || produces) OUT.enriched += 1;
    OUT.contracts[contract] = (OUT.contracts[contract] ?? 0) + 1;
  }

  // Presets run their host's code: inherit the host's execution truth.
  for (const [id, info] of Object.entries(classify)) {
    if (!info.preset) continue;
    const parts = info.preset.split('/');
    const host = classify[`jellykit.${parts[0]}.${parts[1]}`];
    if (!host) continue;
    info.contract = host.contract;
    info.io = host.io;
    info.shell = host.shell;
    info.mode = host.mode;
    info.heavy = host.heavy;
  }
  for (const t of tools) {
    const info = classify[t.id];
    if (!info) continue;
    t.contract = info.contract;
    t.io = info.io ?? null;
    t.shell = info.shell;
    t.heavy = info.heavy;
  }

  writeFileSync(catalogPath, JSON.stringify({ generatedAt: new Date().toISOString(), source: 'eaglekit-registry', tools }, null, 1));
  mkdirSync(dirname(classifyPath), { recursive: true });
  writeFileSync(classifyPath, JSON.stringify({ generatedAt: new Date().toISOString(), tools: classify }, null, 1));
  console.log(`[jellykit-catalog] ${OUT.tools} tools · ${OUT.enriched} with graph edges · contracts: ${JSON.stringify(OUT.contracts)}`);
} else {
  // Sibling absent (CI): keep the shipped catalog, classify from it honestly.
  const shipped = JSON.parse(readFileSync(catalogPath, 'utf8'));
  const classify = {};
  for (const t of shipped.tools) {
    classify[t.id] = { category: t.category, slug: t.id.split('.').pop(), contract: t.contract ?? 'unknown', shell: t.shell ?? null, mode: null, heavy: t.heavy ?? false, preset: t.preset ?? null };
  }
  mkdirSync(dirname(classifyPath), { recursive: true });
  writeFileSync(classifyPath, JSON.stringify({ generatedAt: new Date().toISOString(), tools: classify }, null, 1));
  console.log(`[jellykit-catalog] sibling repo absent — shipped catalog kept (${shipped.tools.length} tools), contracts unknown`);
}
rmSync(bundlePath, { force: true });