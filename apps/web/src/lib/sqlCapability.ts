/**
 * eagle.data.sql.v1 — real SQL over the ingested CSV via DuckDB-WASM.
 * Read-only SELECT/WITH over table `t`; results are plain JSON rows.
 */
import type { CapabilityManifest } from '@eagle/contracts';
import { validateAgainstSchema } from '@eagle/contracts';
import { runSqlOnCsv, createTable, listTables, assertSafeSql } from './duckdb';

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
    assertSafeSql(sql);
    const rows = await runSqlOnCsv(csvText, sql);
    return { rows };
  },
  async validate(output) {
    const r = validateAgainstSchema(output, { type: 'object', required: ['rows'] }, 'eagle.data.sql.check');
    return { valid: r.valid && Array.isArray((output as { rows: unknown[] }).rows), validator: 'eagle.data.sql.check' };
  },
};


export const tableCreateCap: CapabilityManifest = {
  id: 'eagle.data.table.create.v1',
  version: '0.1.0',
  description: 'Create a named workspace table from a SELECT over registered datasets/tables (controlled CTAS). Enables joins, aggregates and scenario tables per task.',
  category: 'data',
  tags: ['sql', 'duckdb', 'table', 'create', 'join', 'ddl', 'dataset', 'custom'],
  inputSchema: {
    type: 'object',
    required: ['name', 'sql'],
    properties: { name: { type: 'string' }, sql: { type: 'string' }, activeCsv: { type: 'string' } },
  },
  outputSchema: { type: 'object', required: ['name'], properties: { name: { type: 'string' } } },
  accepts: ['table', 'csv'],
  produces: ['table'],
  executionTarget: 'browser-worker',
  deterministic: true,
  cacheable: true,
  effects: 'local-write',
  timeoutMs: 30000,
  async execute(input) {
    const { name, sql, activeCsv } = input as { name: string; sql: string; activeCsv?: string };
    return createTable(name, sql, activeCsv);
  },
  async validate(output) {
    const r = validateAgainstSchema(output, { type: 'object', required: ['name'] }, 'table.create.check');
    return { ...r, validator: 'table.create.check' };
  },
};

export const tablesListCap: CapabilityManifest = {
  id: 'eagle.data.tables.list.v1',
  version: '0.1.0',
  description: 'List tables available in the workspace: registered datasets (data_<hash>) and derived tables created for this task.',
  category: 'data',
  tags: ['sql', 'duckdb', 'tables', 'catalog', 'list', 'dataset'],
  inputSchema: { type: 'object', required: [], properties: {} },
  outputSchema: { type: 'object', required: ['tables'], properties: { tables: { type: 'array' } } },
  accepts: ['*'],
  produces: ['catalog'],
  executionTarget: 'browser-worker',
  deterministic: true,
  cacheable: false,
  effects: 'none',
  timeoutMs: 10000,
  async execute() {
    return { tables: await listTables() };
  },
};
