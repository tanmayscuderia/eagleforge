/**
 * DuckDB-WASM — browser analytics layer.
 *
 * Datasets: each CSV becomes a persistent `data_<hash12>` table; `t` aliases
 * the active dataset (back-compat). Workspace-created tables via controlled
 * CTAS (`CREATE TABLE <name> AS SELECT …`) — everything else stays blocked.
 */
import * as duckdb from '@duckdb/duckdb-wasm';
import { TableScope } from './tableScope';

let dbPromise: Promise<duckdb.AsyncDuckDB> | null = null;
const registered = new Set<string>();      // dataset hashes present as data_<h> tables
const createdTables = new Set<string>();    // workspace-created (CTAS) tables

/**
 * WORKSPACE SCOPE (audit P1 — SQL scope). The catalog is shared by every
 * studio in the tab; without scoping, `list_tables` / `query_data` in one
 * workspace could discover and read another workspace's tables. Every table
 * carries its owning workspace(s); agent-facing reads are filtered to the
 * ACTIVE workspace and SQL naming a foreign table is rejected (E_SQL_SCOPE).
 */
const scope = new TableScope();
let activeWorkspace = '';
/** Bind subsequent registrations + agent reads to a workspace (called whenever world.workspaceId changes). */
export function setDuckDBWorkspace(workspaceId: string): void { activeWorkspace = workspaceId || ''; }

async function getDB(): Promise<duckdb.AsyncDuckDB> {
  if (!dbPromise) {
    dbPromise = (async () => {
      // Self-hosted bundles (dist/vendor/duckdb) — the engine must not depend
      // on a CDN at runtime: local-first, and no flaky third-party 404s.
      // URLs must be ABSOLUTE: importScripts inside the blob-URL worker
      // rejects root-relative paths.
      const base = `${globalThis.location.origin}${import.meta.env.BASE_URL}`;
      const bundles = {
        mvp: {
          mainModule: `${base}vendor/duckdb/duckdb-mvp.wasm`,
          mainWorker: `${base}vendor/duckdb/duckdb-browser-mvp.worker.js`,
        },
        eh: {
          mainModule: `${base}vendor/duckdb/duckdb-eh.wasm`,
          mainWorker: `${base}vendor/duckdb/duckdb-browser-eh.worker.js`,
          pthreadWorker: `${base}vendor/duckdb/duckdb-browser-coi.pthread.worker.js`,
        },
      };
      const bundle = await duckdb.selectBundle(bundles as never);
      const workerUrl = URL.createObjectURL(
        new Blob([`importScripts("${bundle.mainWorker}");`], { type: 'text/javascript' }),
      );
      const worker = new Worker(workerUrl);
      const db = new duckdb.AsyncDuckDB(new duckdb.ConsoleLogger(duckdb.LogLevel.WARNING), worker);
      await db.instantiate(bundle.mainModule, bundle.pthreadWorker);
      return db;
    })();
  }
  return dbPromise;
}

function hash(text: string): string {
  let h = 0x811c9dc5;
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i);
    h = (h + ((h << 1) + (h << 4) + (h << 7) + (h << 8) + (h << 24))) >>> 0;
  }
  return h.toString(16).padStart(8, '0');
}

import { assertSafeSqlPolicy } from './sqlPolicy';

export function assertSafeSql(sql: string): void {
  assertSafeSqlPolicy(sql, createdTables);
}

/** Register a CSV as a persistent data_<hash> table + refresh the `t` alias. */
async function ensureDataset(db: duckdb.AsyncDuckDB, csvText: string, workspaceId: string = activeWorkspace): Promise<string> {
  const h = hash(csvText);
  const fileName = `data_${h}.csv`;
  const tableName = `data_${h}`;
  if (!registered.has(h)) {
    await db.registerFileText(fileName, csvText);
    const conn = await db.connect();
    try {
      await conn.query(`CREATE OR REPLACE TABLE ${tableName} AS SELECT * FROM read_csv_auto('${fileName}', header = true);`);
    } finally {
      await conn.close();
    }
    registered.add(h);
  }
  scope.join(tableName, workspaceId); // identical content may legitimately serve several workspaces
  return tableName;
}

/** Register a CSV text as a persistent data_<hash> table without running a query. */
/** Pre-boot the WASM engine at idle — first drops land instantly. */
export function warmDuckDB(): void {
  void getDB().catch(() => undefined);
}

export async function registerDataset(csvText: string): Promise<{ name: string }> {
  const db = await getDB();
  const name = await ensureDataset(db, csvText);
  return { name };
}

/**
 * Query mutex: connections share the DuckDB catalog, and `t` is a shared alias.
 * Without serialization, two overlapping queries could read another dataset's
 * rows (found by ISOLATION-E2E-001 in the quality harness).
 */
let sqlChain: Promise<unknown> = Promise.resolve();

/** Run a policy-checked query with table `t` aliased to the given dataset. */
export function runSqlOnCsv(csvText: string, sql: string): Promise<Array<Record<string, unknown>>> {
  const run = sqlChain.then(() => runSqlOnCsvInner(csvText, sql));
  sqlChain = run.catch(() => undefined); // keep the chain alive after failures
  return run;
}

async function runSqlOnCsvInner(csvText: string, sql: string): Promise<Array<Record<string, unknown>>> {
  assertSafeSql(sql);
  const db = await getDB();
  const tableName = await ensureDataset(db, csvText);
  const conn = await db.connect();
  try {
    await conn.query(`CREATE OR REPLACE TABLE t AS SELECT * FROM ${tableName};`);
    const result = await conn.query(sql);
    return result.toArray().map((row) => {
      const o: Record<string, unknown> = {};
      for (const [k, v] of Object.entries(row)) o[k] = v instanceof Uint32Array ? Number(v) : typeof v === 'bigint' ? Number(v) : v;
      return o;
    });
  } finally {
    await conn.close();
  }
}

/** Create a workspace table from a SELECT (over any registered dataset/table). */
export async function createTable(name: string, sql: string, activeCsv?: string): Promise<{ name: string }> {
  assertSafeSql(`CREATE TABLE ${name} AS ${sql}`);
  const db = await getDB();
  if (activeCsv) await ensureDataset(db, activeCsv);
  const conn = await db.connect();
  try {
    await conn.query(`CREATE OR REPLACE TABLE ${name} AS ${sql.trim().replace(/;+$/, '')};`);
  } finally {
    await conn.close();
  }
  createdTables.add(name.toLowerCase());
  scope.join(name, activeWorkspace);
  return { name };
}

/** Tables of ONE workspace (default: the active one) — another workspace's tables are not discoverable. */
export async function listTables(workspaceId: string = activeWorkspace): Promise<Array<{ name: string; kind: 'dataset' | 'derived' }>> {
  const tables: Array<{ name: string; kind: 'dataset' | 'derived' }> = [];
  for (const h of registered) {
    const name = `data_${h}`;
    if (scope.owns(name, workspaceId)) tables.push({ name, kind: 'dataset' });
  }
  for (const n of createdTables) if (scope.owns(n, workspaceId)) tables.push({ name: n, kind: 'derived' });
  return tables;
}

/** Drop every table only `workspaceId` owned (forget / delete a workspace — MEM-04). */
export async function forgetWorkspaceTables(workspaceId: string): Promise<string[]> {
  const orphaned = scope.forget(workspaceId);
  if (!orphaned.length) return [];
  const db = await getDB();
  const dropped: string[] = [];
  const conn = await db.connect();
  try {
    for (const name of orphaned) {
      try {
        await conn.query(`DROP TABLE IF EXISTS ${qid(name)}`);
        dropped.push(name);
      } catch { /* never materialized in this engine session */ }
      createdTables.delete(name);
      for (const h of [...registered]) if (`data_${h}` === name) registered.delete(h);
    }
  } finally {
    await conn.close();
  }
  return dropped;
}

// ─── Agent data access: schema discovery + cross-table SQL (agent surface) ──

/** Honest bound on agent-issued query output. */
export const AGENT_QUERY_ROW_CAP = 200;

/** Schema of a registered/derived table (DESCRIBE) — lets the agent write correct SQL. */
export async function describeTable(name: string): Promise<Array<{ column_name: string; column_type: string }>> {
  const db = await getDB();
  const conn = await db.connect();
  try {
    const result = await conn.query(`DESCRIBE ${qid(name)}`);
    return result.toArray().map((row) => ({
      column_name: String((row as Record<string, unknown>)['column_name'] ?? ''),
      column_type: String((row as Record<string, unknown>)['column_type'] ?? ''),
    }));
  } finally {
    await conn.close();
  }
}

/**
 * Run a policy-checked SELECT over ANY registered/derived tables (documents
 * pages tables, datasets, workspace CTAS tables). Mutex-serialized with every
 * other query; output capped at AGENT_QUERY_ROW_CAP rows.
 */
export function queryTables(sql: string): Promise<Array<Record<string, unknown>>> {
  const run = sqlChain.then(async () => {
    assertSafeSql(sql);
    scope.assertSqlScoped(sql, activeWorkspace); // MEM-02 — a hidden table must also be unqueryable
    const db = await getDB();
    const conn = await db.connect();
    try {
      const result = await conn.query(sql);
      const rows = result.toArray().map((row) => {
        const o: Record<string, unknown> = {};
        for (const [k, v] of Object.entries(row)) o[k] = v instanceof Uint32Array ? Number(v) : typeof v === 'bigint' ? Number(v) : v;
        return o;
      });
      return rows.slice(0, AGENT_QUERY_ROW_CAP);
    } finally {
      await conn.close();
    }
  });
  sqlChain = run.catch(() => undefined);
  return run;
}

// ─── Multi-dataset JOIN (Phase 3, DATA-01) ──────────────────────────────────

/** Serialize row objects to CSV text (RFC-4180 quoting) for registration. */
function arrToCsv(rows: Array<Record<string, unknown>>): string {
  if (!rows.length) return '';
  const cols = Array.from(new Set(rows.flatMap((r) => Object.keys(r))));
  const cell = (v: unknown): string => {
    const s = v === null || v === undefined ? '' : String(v);
    return /[",\n]/.test(s) ? `"${s.replaceAll('"', '""')}"` : s;
  };
  return [cols.join(','), ...rows.map((r) => cols.map((c) => cell(r[c])).join(','))].join('\n');
}

const qid = (id: string) => `"${id.replaceAll('"', '""')}"`;

/**
 * Join two row-arrays on a shared key via the local DuckDB engine.
 * Mutex-serialized like every query (the catalog is shared). `onA`/`onB`
 * default to each side's first column.
 */
export async function joinDatasets(
  rowsA: Array<Record<string, unknown>>,
  rowsB: Array<Record<string, unknown>>,
  opts?: { onA?: string; onB?: string; kind?: 'inner' | 'left' },
): Promise<Array<Record<string, unknown>>> {
  if (!rowsA.length || !rowsB.length) return [];
  const kind = opts?.kind === 'left' ? 'LEFT' : 'INNER';
  const keysA = Object.keys(rowsA[0]);
  const keysB = Object.keys(rowsB[0]);
  const onA = opts?.onA && keysA.includes(opts.onA) ? opts.onA : keysA[0];
  const onB = opts?.onB && keysB.includes(opts.onB) ? opts.onB : keysB[0];
  const run = sqlChain.then(async () => {
    assertSafeSql(`SELECT a.*, b.* FROM t JOIN __b ON ${qid(onA)} = ${qid(onB)}`);
    const db = await getDB();
    const nameA = await ensureDataset(db, arrToCsv(rowsA));
    const nameB = await ensureDataset(db, arrToCsv(rowsB));
    const conn = await db.connect();
    try {
      await conn.query(`CREATE OR REPLACE TABLE t AS SELECT * FROM ${nameA};`);
      const result = await conn.query(`SELECT a.* EXCLUDE (${qid(onA)}), b.* FROM t a ${kind} JOIN ${nameB} b ON a.${qid(onA)} = b.${qid(onB)};`);
      return result.toArray().map((row) => {
        const o: Record<string, unknown> = {};
        for (const [k, v] of Object.entries(row)) o[k] = typeof v === 'bigint' ? Number(v) : v;
        return o;
      });
    } finally {
      await conn.close();
    }
  });
  sqlChain = run.catch(() => undefined);
  return run;
}
