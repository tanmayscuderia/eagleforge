/**
 * One-off codemod: strip dead leading-bang Tailwind classes.
 *
 * This repo is on Tailwind v4, which moved the important modifier to the
 * TRAILING position (`text-xs!`). Leading-bang classes (`!text-xs`) generate
 * no CSS — they are dead weight that silently lost to component rules.
 * After the cascade-layer fix (styles.css: components < utilities), a plain
 * utility wins over `.eagle-*` rules, which is what the `!` was trying to
 * force. So: `!utility` → `utility`.
 *
 *   node strip-dead-bangs.mjs           # census only
 *   APPLY=1 node strip-dead-bangs.mjs   # rewrite files
 */
import fs from 'node:fs';
import path from 'node:path';

const ROOT = process.argv[2] ?? new URL('../src', import.meta.url).pathname;
const APPLY = !!process.env.APPLY;

const PREFIXES = [
  'text-', 'bg-', 'py-', 'px-', 'pt-', 'pb-', 'pl-', 'pr-', 'p-', 'my-', 'mx-', 'mt-', 'mb-', 'ml-', 'mr-', 'm-',
  'w-', 'h-', 'min-w-', 'max-w-', 'min-h-', 'max-h-', 'rounded-', 'border-', 'font-', 'shadow-', 'gap-', 'opacity-',
  'leading-', 'tracking-', 'whitespace-', 'overflow-', 'z-', 'ring-', 'items-', 'justify-', 'content-', 'self-',
  'place-', 'inset-', 'top-', 'bottom-', 'left-', 'right-', 'cursor-', 'select-', 'transition-', 'duration-',
  'ease-', 'animate-', 'grid-', 'col-', 'row-', 'basis-', 'grow-', 'shrink-', 'order-', 'divide-', 'outline-',
  'appearance-', 'pointer-', 'scroll-', 'snap-', 'translate-', 'rotate-', 'scale-', 'skew-', 'origin-', 'align-',
  'aspect-', 'columns-', 'fill-', 'stroke-', 'decoration-', 'accent-', 'caret-', 'object-', 'list-', 'underline-',
  'space-', 'truncate',
];

// A bang-token with at least one dash segment (arbitrary values included).
const TOKEN = /!([a-z][a-z0-9]*(?:-[a-z0-9.[\]#%/()_-]+)+)/g;

function walk(dir) {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) return walk(p);
    return e.name.endsWith('.tsx') || e.name.endsWith('.ts') ? [p] : [];
  });
}

const census = new Map();
const edits = [];
for (const file of walk(ROOT)) {
  const src = fs.readFileSync(file, 'utf8');
  let out = '';
  let last = 0;
  for (const m of src.matchAll(TOKEN)) {
    const token = m[1];
    if (!PREFIXES.some((p) => token.startsWith(p) || token === p.slice(0, -1))) continue;
    // Only when the bang follows whitespace/quote/backtick — never `a!.b` TS.
    const before = src[m.index - 1] ?? '';
    if (!/[\s`'"]/.test(before)) continue;
    census.set(token, (census.get(token) ?? 0) + 1);
    if (APPLY) {
      out += src.slice(last, m.index) + token;
      last = m.index + m[0].length;
    }
  }
  if (APPLY && last > 0) {
    out += src.slice(last);
    fs.writeFileSync(file, out);
    edits.push(file);
  }
}

for (const [token, n] of [...census].sort((a, b) => b[1] - a[1])) console.log(`${String(n).padStart(4)}  ${token}`);
console.log(APPLY ? `\nrewrote ${edits.length} files:\n${edits.join('\n')}` : `\n(census only — rerun with APPLY=1)`);
