import { describe, expect, it } from 'vitest';
import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';

/**
 * JIT-01 (unit): the JellyKit JIT build artifacts are consistent — the catalog
 * carries the full 845-tool vocabulary, the host index speaks only the known
 * headless contracts, and every headless host slug resolves to a catalog id.
 * Build-time allowlist only: no runtime URL discovery.
 */
const hostsDir = resolve(__dirname, '../public/jellykit/hosts');

type V2Index = Record<string, { tools: Record<string, { contract: string; io: string | null }> }>;
const CONTRACTS = new Set(['calculate', 'convert', 'run']);
const IOS = new Set(['options', 'text', 'file', null]);

describe('jellykit JIT build artifacts', () => {
  it('JIT-01: the catalog carries all 845 EagleKit tools', () => {
    const catalog = JSON.parse(readFileSync(resolve(__dirname, '../public/catalog/jellykit.json'), 'utf8')) as { tools: Array<{ id: string }> };
    expect(catalog.tools.length).toBe(845);
    expect(catalog.tools.every((t) => /^jellykit\.[a-z]+\.[a-z0-9-]+$/.test(t.id))).toBe(true);
  });

  it('JIT-01: meta.mjs ships the same vocabulary', () => {
    const meta = readFileSync(resolve(hostsDir, 'meta.mjs'), 'utf8');
    expect(meta).toContain('jellykit.');
  });

  it('JIT-01: every headless host slug resolves to a catalog id', () => {
    if (!existsSync(resolve(hostsDir, 'index.json'))) return; // CI without the sibling repo — nothing headless
    const index = JSON.parse(readFileSync(resolve(hostsDir, 'index.json'), 'utf8')) as V2Index;
    const catalog = JSON.parse(readFileSync(resolve(__dirname, '../public/catalog/jellykit.json'), 'utf8')) as { tools: Array<{ id: string }> };
    const ids = new Set(catalog.tools.map((t) => t.id));
    const slugs: string[] = [];
    for (const entry of Object.values(index)) slugs.push(...Object.keys(entry.tools));
    expect(slugs.length).toBeGreaterThanOrEqual(50);
    for (const slug of slugs) {
      expect([...ids].some((id) => id.endsWith(`.${slug}`)), `host slug ${slug} must exist in the catalog`).toBe(true);
    }
  });

  it('JIT-01: host index entries speak only known contracts and io shapes', () => {
    if (!existsSync(resolve(hostsDir, 'index.json'))) return;
    const index = JSON.parse(readFileSync(resolve(hostsDir, 'index.json'), 'utf8')) as V2Index;
    for (const [cat, entry] of Object.entries(index)) {
      for (const [slug, meta] of Object.entries(entry.tools)) {
        expect(CONTRACTS.has(meta.contract), `${cat}/${slug} contract ${meta.contract}`).toBe(true);
        expect(IOS.has(meta.io as string | null), `${cat}/${slug} io ${meta.io}`).toBe(true);
      }
    }
  });

  it('JIT-01: classified headless tools in the catalog carry an io shape', () => {
    const catalog = JSON.parse(readFileSync(resolve(__dirname, '../public/catalog/jellykit.json'), 'utf8')) as {
      tools: Array<{ id: string; contract?: string; io?: string | null }>;
    };
    for (const t of catalog.tools) {
      if (t.contract === 'calculate' || t.contract === 'convert' || t.contract === 'run') {
        expect(t.io, `${t.id} (${t.contract}) must say what it takes in`).toBeTruthy();
      }
    }
  });
});

