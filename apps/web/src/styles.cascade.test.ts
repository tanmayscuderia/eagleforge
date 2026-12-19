/**
 * Unit — the styles.css cascade contract (see DESIGN.md).
 * Guards the layer architecture that Phase 1 established:
 *   tokens → @layer base → @layer components → utilities → @layer eagle-context
 * No `.eagle-*` rule may escape the component/eagle-context layers, no
 * `!important` may return, and dead leading-bang Tailwind classes may not
 * come back (Tailwind v4 only supports the trailing modifier).
 */
import { describe, expect, it } from 'vitest';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const CSS = readFileSync(new URL('./styles.css', import.meta.url), 'utf8');

/** Top-level layer blocks of a named layer, with their spans. */
function layerSpans(css: string, name: string): Array<[number, number]> {
  const spans: Array<[number, number]> = [];
  const re = new RegExp(`@layer ${name}\\s*\\{`, 'g');
  for (const m of css.matchAll(re)) {
    let depth = 1;
    let i = m.index + m[0].length;
    while (depth > 0 && i < css.length) {
      if (css[i] === '{') depth += 1;
      else if (css[i] === '}') depth -= 1;
      i += 1;
    }
    spans.push([m.index, i]);
  }
  return spans;
}

function insideSpan(pos: number, spans: Array<[number, number]>): boolean {
  return spans.some(([a, b]) => pos >= a && pos < b);
}

describe('cascade contract (UI-ARCH)', () => {
  it('UI-ARCH-01: every .eagle-* rule lives inside @layer components or @layer eagle-context', () => {
    const spans = [...layerSpans(CSS, 'components'), ...layerSpans(CSS, 'eagle-context')];
    const rule = /\.eagle-[a-z0-9-]*[a-z0-9]\s*[,{]/g;
    for (const m of CSS.matchAll(rule)) {
      expect(insideSpan(m.index, spans), `unlayered .eagle-* rule at index ${m.index}: ${CSS.slice(m.index, m.index + 40)}`).toBe(true);
    }
  });

  it('UI-ARCH-02: eagle-context is the only layer allowed above utilities', () => {
    const components = CSS.indexOf('@layer components');
    const context = CSS.indexOf('@layer eagle-context');
    expect(components).toBeGreaterThan(-1);
    expect(context).toBeGreaterThan(components);
    const css = CSS.replace(/\/\*[\s\S]*?\*\//g, ''); // comments may mention the word
    expect(css.match(/!important/g) ?? []).toHaveLength(2); // base reduced-motion kill switch only
  });

  it('UI-ARCH-03: @theme inline maps only vars that exist in the token blocks', () => {
    const theme = CSS.match(/@theme inline\s*\{([\s\S]*?)\n\}/)?.[1] ?? '';
    const mapped = [...theme.matchAll(/--color-([a-z0-9-]+):\s*var\((--[a-z0-9-]+)\)/g)];
    expect(mapped.length).toBeGreaterThanOrEqual(9);
    for (const [, , token] of mapped) {
      expect(CSS.includes(`${token}:`), `${token} must be defined in :root/[data-theme]`).toBe(true);
    }
  });

  it('UI-ARCH-04: no hand-rolled duplicates of generated utilities', () => {
    expect(CSS).not.toMatch(/^\.text-ink\s*\{/m);
    expect(CSS).not.toMatch(/^\.text-ink-2\s*\{/m);
    expect(CSS).not.toMatch(/^\.text-muted\s*\{/m);
    expect(CSS).toContain('@custom-variant dark');
  });

  it('UI-ARCH-05: no dead leading-bang Tailwind classes anywhere in src', () => {
    const PREFIXES = ['text-', 'bg-', 'py-', 'px-', 'p-', 'm-', 'rounded-', 'border-', 'font-', 'shadow-', 'items-', 'w-', 'h-'];
    const TOKEN = /!([a-z][a-z0-9]*(?:-[a-z0-9.[\]#%/()_-]+)+)/g;
    let srcDir: string;
    try {
      srcDir = fileURLToPath(new URL('./', import.meta.url));
    } catch {
      srcDir = join(process.cwd(), 'src');
    }
    const walk = (dir: string): string[] =>
      readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
        const p = join(dir, e.name);
        if (statSync(p).isDirectory()) return walk(p);
        return /\.(tsx|ts)$/.test(e.name) && !/\.test\./.test(e.name) ? [p] : [];
      });
    for (const file of walk(new URL('.', import.meta.url).pathname)) {
      const src = readFileSync(file, 'utf8');
      for (const m of src.matchAll(TOKEN)) {
        const before = src[m.index - 1] ?? '';
        if (!/[\s`'"]/.test(before)) continue;
        if (PREFIXES.some((p) => m[1].startsWith(p))) {
          throw new Error(`dead leading-bang class "!${m[1]}" in ${file} — use "${m[1]}" (utilities beat components now)`);
        }
      }
    }
  });
});
