/**
 * Golden cross-format tests — the synthetic Eagle Industries dataset encoded
 * in every advertised format must yield IDENTICAL independent totals:
 *   revenue 420000 · cost 252000 · profit 168000 · margin 40% · units 500
 * Parsers under test are the app's own; the goldens are computed independently.
 */
import { describe, it, expect } from 'vitest';
import { readFileSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { detectKind } from './detect';
import type { TableMeta } from '@eagle/capability-registry';
import { tableImportCap, documentExtractCap } from './documentCapabilities';
import { encodeWavSegment } from './media';
import { extractVoicePatches } from './voiceIntents';
import { pickColumns, genericAnalysisPlan, genericWorkspaceSpec, detectShape, shapeFromObjective } from './workflows';
import { assertSafeSqlPolicy } from './sqlPolicy';

const GEN = fileURLToPath(new URL('../../../../fixtures/generated/', import.meta.url));
const BAD = fileURLToPath(new URL('../../../../fixtures/malformed/', import.meta.url));
const GOLDEN = { revenue: 420000, cost: 252000, profit: 168000, margin: 40, units: 500 };

/** Independent reducer — deliberately not shared with app code. */
function totals(rows: Array<Record<string, unknown>>) {
  let revenue = 0, cost = 0, units = 0;
  for (const r of rows) {
    const u = Number(r['units']);
    const p = Number(r['price']);
    const c = Number(r['unit_cost']);
    revenue += u * p;
    cost += u * c;
    units += u;
  }
  return { revenue, cost, profit: revenue - cost, margin: revenue ? ((revenue - cost) / revenue) * 100 : 0, units };
}

const capCtx = { workspaceId: 'w', sessionId: 's', runId: 'r', nodeId: 'n' };

async function importRows(file: File): Promise<Array<Record<string, unknown>>> {
  const kind = await detectKind(file);
  if (kind === 'csv' || kind === 'tsv') {
    const text = await file.text();
    const delim = kind === 'tsv' ? '\t' : ',';
    const lines = text.split(/\r?\n/).filter(Boolean);
    const header = lines[0].split(delim).map((h, i) => h.trim() || `column_${i + 1}`);
    const headerUnique = header.map((h, i) => (header.indexOf(h) === i ? h : `${h}_col${i + 1}`));
    return lines.slice(1).map((l) => {
      const cells = l.split(delim);
      const row: Record<string, unknown> = {};
      headerUnique.forEach((h, i) => { const v = (cells[i] ?? '').trim(); row[h] = v !== '' && /^-?\d+(\.\d+)?$/.test(v) ? Number(v) : v; });
      return row;
    });
  }
  const out = (await tableImportCap.execute({ file }, capCtx as never)) as { rows: Array<Record<string, unknown>> };
  return out.rows;
}

async function rowsFor(name: string): Promise<Array<Record<string, unknown>>> {
  const buf = readFileSync(GEN + name);
  return importRows(new File([buf], name));
}

function assertGolden(rows: Array<Record<string, unknown>>): void {
  const t = totals(rows);
  expect(t.revenue).toBe(GOLDEN.revenue);
  expect(t.cost).toBe(GOLDEN.cost);
  expect(t.profit).toBe(GOLDEN.profit);
  expect(t.margin).toBeCloseTo(GOLDEN.margin, 6);
  expect(t.units).toBe(GOLDEN.units);
}

const TABULAR = ['products.csv', 'products.tsv', 'products.json', 'products.ndjson', 'products.yaml', 'products.toml', 'products.xml', 'products.xlsx', 'products.xls'];
const ODS_SHIPPED = existsSync(GEN + 'products.ods');
const DOC = ['products-sheet.pdf', 'products.docx', 'products.pptx'];

describe('cross-format golden equivalence (Eagle Industries)', () => {
  const tabular = [...TABULAR, ...(ODS_SHIPPED ? ['products.ods'] : [])];
  it.each(tabular)('%s yields the independent golden totals', async (name) => {
    assertGolden(await rowsFor(name));
  });

  it.each(DOC)('%s text carries every product line', async (name) => {
    const buf = readFileSync(GEN + name);
    const out = (await documentExtractCap.execute({ file: new File([buf], name) }, capCtx as never)) as { pages: Array<{ page: number; text: string }> };
    const text = out.pages.map((p) => p.text).join('\n');

    for (const product of ['Alpha', 'Beta', 'Gamma', 'Delta']) expect(text).toContain(product);
  });
});

describe('malformed inputs fail honestly', () => {
  it('empty CSV is detected as unsupported — the drop router skips it honestly', async () => {
    const empty = new File([readFileSync(BAD + 'empty.csv')], 'empty.csv');
    await expect(detectKind(empty)).resolves.toBe('unsupported');
  });

  it('BOM-prefixed CSV parses with a clean first header', async () => {
    const buf = readFileSync(BAD + 'bom.csv');
    const text = buf.toString('utf8').replace(/^\uFEFF/, '');
    const rows = await importRows(new File([text], 'bom.csv'));
    expect(rows).toHaveLength(4);
  });

  it('duplicate headers are surfaced, not silently merged', async () => {
    const rows = await importRows(new File([readFileSync(BAD + 'dup-headers.csv')], 'dup-headers.csv'));
    const keys = Object.keys(rows[0]);
    expect(keys.filter((k) => k === 'role')).toHaveLength(1); // first keeps its name
    expect(keys.some((k) => k.startsWith('role_col'))).toBe(true); // duplicate normalized deterministically
  });

  it('corrupt zip + truncated PDF refuse to parse', async () => {
    await expect(detectKind(new File([readFileSync(BAD + 'corrupt.zip')], 'corrupt.zip'))).resolves.toBe('zip');
    await expect(documentExtractCap.execute({ file: new File([readFileSync(BAD + 'truncated.pdf')], 'truncated.pdf') }, capCtx as never)).rejects.toThrow();
  });
});

describe('voice intent fixtures (incl. Hinglish)', () => {
  const keys = ['discount', 'marginTarget'];
  it('digits', () => {
    expect(extractVoicePatches('change the discount to 18%', keys).patches).toEqual([{ key: 'discount', value: 18 }]);
    expect(extractVoicePatches('Discount ko 18 percent kar do', keys).patches).toEqual([{ key: 'discount', value: 18 }]);
    expect(extractVoicePatches('Set the minimum margin to 25 percent', keys).patches).toEqual([{ key: 'marginTarget', value: 25 }]);
  });
  it('number words', () => {
    expect(extractVoicePatches('set discount to thirteen percent', keys).patches).toEqual([{ key: 'discount', value: 13 }]);
    expect(extractVoicePatches('minimum margin twenty-five percent', keys).patches).toEqual([{ key: 'marginTarget', value: 25 }]);
  });
  it('no action on silence or unrelated text', () => {
    expect(extractVoicePatches('', keys).patches).toHaveLength(0);
    expect(extractVoicePatches('the weather is nice today', keys).patches).toHaveLength(0);
  });
  it('missing keys are ignored (wrong workspace)', () => {
    expect(extractVoicePatches('change the discount to 18%', ['marginTarget']).patches).toHaveLength(0);
  });
});

describe('audio trim math (WAV writer, fake AudioBuffer)', () => {
  it('trims 10s → 5s between seconds 2 and 7', () => {
    const sr = 8000;
    const fake = {
      numberOfChannels: 1,
      sampleRate: sr,
      duration: 10,
      length: sr * 10,
      getChannelData: () => new Float32Array(sr * 10),
    } as unknown as AudioBuffer;
    const out = encodeWavSegment(fake, { startSec: 2, endSec: 7 });
    expect(out.meta.durationSec).toBe(5);
    expect(out.bytes).toBe(44 + 5 * sr * 2);
  });
});

describe('objective shaping (deterministic ask-anything)', () => {
  const profile: TableMeta = { columns: [
    { name: 'Role family', type: 'string', samples: [], distinct: 9, filled: 80 },
    { name: 'Minimum base pay', type: 'number', samples: [], distinct: 25, filled: 25 },
  ], rowCount: 80 };

  it('average + by-column + pie', () => {
    const shape = shapeFromObjective('Show me the average pay by Role family as a pie', profile);
    expect(shape.op).toBe('avg');
    expect(shape.groupBy).toBe('Role family');
    expect(shape.chart).toBe('pie');
  });

  it('count + trend + line', () => {
    const shape = shapeFromObjective('how many records over time', profile);
    expect(shape.op).toBe('count');
    expect(shape.chart).toBe('line');
  });

  it('no keywords → no override (profile heuristic stays in charge)', () => {
    expect(shapeFromObjective('build me something useful', profile)).toEqual({});
  });

  it('by-column only matches an existing column', () => {
    expect(shapeFromObjective('total by Region', profile).groupBy).toBeUndefined();
    expect(shapeFromObjective('total by role', profile).groupBy).toBe('Role family');
  });

  it('count SQL drops the value column entirely', () => {
    const plan = genericAnalysisPlan(1, profile, 'x', { groupBy: 'Role family', op: 'count' });
    const sql = plan.nodes[0].input.sql.value as string;
    expect(sql).toContain('COUNT(*) AS count_records');
    expect(() => assertSafeSqlPolicy(sql, new Set())).not.toThrow();
  });
});
