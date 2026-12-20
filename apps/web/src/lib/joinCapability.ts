import type { CapabilityManifest } from '@eagle/contracts';
import { validateAgainstSchema } from '@eagle/contracts';
import { joinDatasets } from './duckdb';

/** Minimal RFC-4180 CSV → rows (quoted cells, embedded commas/newlines). */
export function parseCsvRows(text: string): Array<Record<string, unknown>> {
  const lines: string[][] = [];
  let cur: string[] = [];
  let cell = '';
  let inQ = false;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (inQ) {
      if (ch === '"' && text[i + 1] === '"') { cell += '"'; i++; }
      else if (ch === '"') inQ = false;
      else cell += ch;
    } else if (ch === '"') inQ = true;
    else if (ch === ',') { cur.push(cell); cell = ''; }
    else if (ch === '\n' || ch === '\r') {
      if (ch === '\r' && text[i + 1] === '\n') i++;
      cur.push(cell); cell = '';
      if (cur.some((c) => c !== '')) lines.push(cur);
      cur = [];
    } else cell += ch;
  }
  cur.push(cell);
  if (cur.some((c) => c !== '')) lines.push(cur);
  if (lines.length < 1) return [];
  const header = lines[0];
  return lines.slice(1).map((cells) => {
    const o: Record<string, unknown> = {};
    header.forEach((h, i) => {
      const v = cells[i] ?? '';
      o[h] = v !== '' && !isNaN(Number(v)) ? Number(v) : v;
    });
    return o;
  });
}

/**
 * Multi-dataset JOIN (Phase 3, DATA-01) — two ingested tables, one shared
 * key, one local DuckDB engine. The kernel routes it like any node.
 */
export const joinCap: CapabilityManifest = {
  id: 'eagle.data.join.v1',
  version: '0.1.0',
  description: 'Join two datasets on a shared key (inner or left) through the local DuckDB engine. Fully local, deterministic.',
  category: 'data',
  tags: ['join', 'datasets', 'duckdb', 'sql', 'merge', 'analytics'],
  inputSchema: {
    type: 'object',
    required: ['csvA', 'csvB'],
    properties: {
      csvA: { type: ['array', 'string'], description: 'left rows, or raw CSV text' },
      csvB: { type: ['array', 'string'], description: 'right rows, or raw CSV text' },
      onA: { type: 'string' },
      onB: { type: 'string' },
      kind: { type: 'string', enum: ['inner', 'left'] },
    },
  },
  outputSchema: { type: 'object', required: ['rows', 'count'], properties: { rows: { type: 'array' }, count: { type: 'number' } } },
  accepts: ['table'],
  produces: ['table'],
  executionTarget: 'browser-main',
  deterministic: true,
  cacheable: true,
  effects: 'none',
  timeoutMs: 15000,
  async execute(input) {
    const raw = input as {
      csvA: Array<Record<string, unknown>> | string;
      csvB: Array<Record<string, unknown>> | string;
      onA?: string;
      onB?: string;
      kind?: 'inner' | 'left';
    };
    // executor input refs pass values verbatim — dataset inputs may be row
    // arrays OR raw CSV text; parse text so both shapes work
    const csvA = typeof raw.csvA === 'string' ? parseCsvRows(raw.csvA) : raw.csvA;
    const csvB = typeof raw.csvB === 'string' ? parseCsvRows(raw.csvB) : raw.csvB;
    const rows = await joinDatasets(csvA, csvB, { onA: raw.onA, onB: raw.onB, kind: raw.kind });
    return { rows, count: rows.length };
  },
  async validate(output) {
    const r = validateAgainstSchema(output, { type: 'object', required: ['rows', 'count'] }, 'data.join.check');
    return { valid: r.valid, validator: 'data.join.check' };
  },
};