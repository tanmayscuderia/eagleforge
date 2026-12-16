/**
 * eagle.data.sql.v1 — real SQL over the ingested CSV via DuckDB-WASM.
 * Read-only SELECT/WITH over table `t`; results are plain JSON rows.
 */
import type { CapabilityManifest } from '@eagle/contracts';
import { validateAgainstSchema } from '@eagle/contracts';
import { runSqlOnCsv, assertReadOnlySql } from './duckdb';

export const sqlCapability: CapabilityManifest = {
  id: 'eagle.data.sql.v1',
  version: '0.1.0',
  description: 'Run read-only SELECT SQL against the ingested dataset in DuckDB-WASM (table `t`). Deterministic and local — full SQL power without a model call.',
  category: 'data',
  tags: ['sql', 'duckdb', 'query', 'analytics', 'join', 'group', 'aggregate', 'filter', 'data'],
  inputSchema: {
    type: 'object',
    required: ['csvText', 'sql'],
    properties: { csvText: { type: 'string' }, sql: { type: 'string' } },
  },
  outputSchema: { type: 'object', required: ['rows'], properties: { rows: { type: 'array' } } },
  accepts: ['csv', 'text/csv', 'workbook', 'table'],
  produces: ['table'],
  executionTarget: 'browser-worker',
  deterministic: true,
  cacheable: true,
  effects: 'none',
  timeoutMs: 30000,
  async execute(input, ctx) {
    const { csvText, sql } = input as { csvText: string; sql: string };
    assertReadOnlySql(sql);
    const rows = await runSqlOnCsv(csvText, sql);
    return { rows };
  },
  async validate(output) {
    const r = validateAgainstSchema(output, { type: 'object', required: ['rows'] }, 'eagle.data.sql.check');
    return { valid: r.valid && Array.isArray((output as { rows: unknown[] }).rows), validator: 'eagle.data.sql.check' };
  },
};
