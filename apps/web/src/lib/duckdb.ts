/**
 * DuckDB-WASM — in-browser analytics engine (lazy singleton).
 * Data lives and dies in the browser: registered CSV → read-only SELECT.
 */
import * as duckdb from '@duckdb/duckdb-wasm';

let dbPromise: Promise<duckdb.AsyncDuckDB> | null = null;
const registeredNames = new Set<string>();

async function getDB(): Promise<duckdb.AsyncDuckDB> {
  if (!dbPromise) {
    dbPromise = (async () => {
      const bundles = duckdb.getJsDelivrBundles();
      const bundle = await duckdb.selectBundle(bundles);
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

/** Read-only guard: generated SQL may only SELECT from table `t`. */
const SQL_BLOCKLIST = /\b(insert|update|delete|drop|alter|create|attach|detach|pragma|copy|export)\b/i;
export function assertReadOnlySql(sql: string): void {
  const trimmed = sql.trim();
  if (!/^select\b/i.test(trimmed) && !/^with\b/i.test(trimmed)) {
    throw Object.assign(new Error('only SELECT/WITH queries are permitted'), { code: 'E_SQL_READONLY', recoverable: false });
  }
  if (SQL_BLOCKLIST.test(trimmed)) {
    throw Object.assign(new Error('write/DDL statements are not permitted'), { code: 'E_SQL_WRITE', recoverable: false });
  }
}

/**
 * Run a read-only SQL query over table `t` built from the given CSV text.
 * The table is (re)created per dataset content-hash so multiple files work.
 */
export async function runSqlOnCsv(csvText: string, sql: string): Promise<Array<Record<string, unknown>>> {
  assertReadOnlySql(sql);
  const db = await getDB();
  const conn = await db.connect();
  try {
    const name = `data_${hash(csvText).slice(0, 12)}.csv`;
    if (!registeredNames.has(name)) {
      await db.registerFileText(name, csvText);
      registeredNames.add(name);
    }
    await conn.query(`CREATE OR REPLACE TABLE t AS SELECT * FROM read_csv_auto('${name}', header = true);`);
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

function hash(text: string): string {
  // FNV-1a — content hash for cache keys; not cryptographic.
  let h = 0x811c9dc5;
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i);
    h = (h + ((h << 1) + (h << 4) + (h << 7) + (h << 8) + (h << 24))) >>> 0;
  }
  return h.toString(16);
}
