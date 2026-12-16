/**
 * EagleForge — tabular ingestion beyond CSV: JSON/NDJSON/YAML/TOML/XML → typed
 * rows; legacy XLS/ODS via SheetJS (vendored, Apache-2.0). All deterministic,
 * all local. Reuses the CSV runtime downstream (profile → CTAS → SQL).
 */

function flatten(value: unknown, prefix = '', out: Record<string, unknown> = {}, depth = 0): Record<string, unknown> {
  if (depth > 3 || value === null || typeof value !== 'object' || Array.isArray(value)) {
    out[prefix || 'value'] = value;
    return out;
  }
  for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
    const key = prefix ? `${prefix}.${k}` : k;
    if (v !== null && typeof v === 'object' && !Array.isArray(v)) flatten(v, key, out, depth + 1);
    else if (Array.isArray(v)) out[key] = JSON.stringify(v);
    else out[key] = v;
  }
  return out;
}

/** Any JSON value → rows: arrays of objects, arrays of scalars, or a whole object. */
export function jsonToRows(parsed: unknown): Array<Record<string, unknown>> {
  if (Array.isArray(parsed)) {
    if (!parsed.length) return [];
    if (parsed.every((r) => r !== null && typeof r === 'object' && !Array.isArray(r))) {
      return (parsed as unknown[]).map((r) => flatten(r));
    }
    return parsed.map((v, i) => ({ index: i + 1, value: v as unknown }));
  }
  if (parsed !== null && typeof parsed === 'object') {
    const obj = parsed as Record<string, unknown>;
    const arr = Object.values(obj).find(
      (v) => Array.isArray(v) && v.length > 0 && v.every((x) => x !== null && typeof x === 'object' && !Array.isArray(x)),
    );
    if (arr && Object.keys(obj).length <= 4) return (arr as unknown[]).map((r) => flatten(r));
    return [flatten(obj)];
  }
  return [{ value: parsed }];
}

export function ndjsonToRows(text: string): Array<Record<string, unknown>> {
  const rows: Array<Record<string, unknown>> = [];
  for (const line of text.split(/\r?\n/)) {
    const t = line.trim();
    if (!t) continue;
    rows.push(...jsonToRows(JSON.parse(t)));
  }
  return rows;
}

export async function rowsFromYaml(text: string): Promise<Array<Record<string, unknown>>> {
  const yaml = (await import('js-yaml')) as unknown as { load(t: string): unknown };
  return jsonToRows(yaml.load(text));
}

export async function rowsFromToml(text: string): Promise<Array<Record<string, unknown>>> {
  const toml = (await import('smol-toml')) as unknown as { parse(t: string): unknown };
  return jsonToRows(toml.parse(text));
}

/** XML → rows: find the widest repeating element; fall back to flattening the root. */
export async function rowsFromXml(text: string): Promise<Array<Record<string, unknown>>> {
  const mod = (await import('fast-xml-parser')) as unknown as { XMLParser: new (o?: unknown) => { parse(t: string): unknown } };
  const parser = new mod.XMLParser({ ignoreAttributes: false, attributeNamePrefix: '@' });
  const tree = parser.parse(text) as unknown;
  let best: { rows: number; node: unknown } | null = null;
  const visit = (node: unknown, depth: number): void => {
    if (depth > 6 || node === null || typeof node !== 'object') return;
    for (const v of Object.values(node as Record<string, unknown>)) {
      if (Array.isArray(v) && v.length > 0 && (best === null || v.length > best.rows) && v.every((x) => x && typeof x === 'object')) {
        best = { rows: v.length, node: v };
      }
      visit(v, depth + 1);
    }
  };
  visit(tree, 0);
  const found = best as { rows: number; node: unknown } | null;
  if (found && found.rows >= 2) return (found.node as unknown[]).map((r) => flatten(r));
  return jsonToRows(tree);
}

function normalizeCell(v: unknown): unknown {
  if (v instanceof Date) return v.toISOString();
  if (v !== null && typeof v === 'object') return JSON.stringify(v);
  return v;
}

/** Legacy XLS / ODS via SheetJS (vendored tarball). First sheet → rows. */
export async function rowsFromSheet(file: Blob, kind: 'xls' | 'ods'): Promise<Array<Record<string, unknown>>> {
  const XLSX = (await import('xlsx')) as unknown as {
    read(data: ArrayBuffer, o: { type: 'array' }): { SheetNames: string[]; Sheets: Record<string, unknown> };
    utils: { sheet_to_json(ws: unknown, o?: unknown): Array<Record<string, unknown>> };
  };
  const wb = XLSX.read(await file.arrayBuffer(), { type: 'array' });
  const ws = wb.Sheets[wb.SheetNames[0]];
  if (!ws) return [];
  return XLSX.utils.sheet_to_json(ws, { defval: '', raw: true }).map((row) => {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(row)) out[String(k).trim() || 'column'] = normalizeCell(v);
    return out;
  });
}

/** Parquet via hyparquet (MIT) — first N rows into the normal row pipeline. */
export async function rowsFromParquet(file: Blob): Promise<Array<Record<string, unknown>>> {
  const mod = (await import('hyparquet')) as unknown as {
    parquetRead(o: { file: ArrayBuffer; onComplete?: (rows: unknown) => void }): unknown;
  };
  const buf = await file.arrayBuffer();
  const normalize = (rows: unknown): Array<Record<string, unknown>> =>
    (Array.isArray(rows) ? rows : []).map((r) => {
      const out: Record<string, unknown> = {};
      for (const [k, v] of Object.entries(r as Record<string, unknown>)) out[k] = normalizeCell(v);
      return out;
    });
  return new Promise((resolve, reject) => {
    const maybe = mod.parquetRead({ file: buf, onComplete: (rows) => resolve(normalize(rows)) });
    if (maybe && typeof (maybe as Promise<unknown>).then === 'function') {
      (maybe as Promise<unknown>).then((rows) => resolve(normalize(rows))).catch(reject);
    }
  });
}
