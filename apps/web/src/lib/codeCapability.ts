/**
 * `eagle.code.run.v1` — the generalized-compute capability: model-authored
 * JavaScript over the workspace's committed tables, executed in a SANDBOXED
 * Web Worker. Doctrine-compliant generalization:
 *   • fresh worker per run, terminated on completion/timeout (10s wall)
 *   • no network (fetch/XHR/WebSocket/importScripts killed in the worker
 *     global), no DOM, no IndexedDB — the code can only touch its inputs
 *   • code ≤ 20 KB, output serialized ≤ 1 MB, rows capped 5000
 *   • named-table writes go ONLY through the controlled DuckDB CTAS path
 *   • EVERY run needs a one-shot human approval of the EXACT payload
 *     (code + input tables) — enforced inside execute(), so no path bypasses it
 * HONESTY: a Web Worker with disabled globals is an isolation aid, NOT a
 * security sandbox for hostile code (same-origin JS can still burn CPU until
 * the 10s wall, and worker-global hardening is best-effort). The approval
 * gate — a human reading the code — is the real boundary today. Autonomous
 * model-authored code execution is disabled on every path.
 */
import type { CapabilityManifest } from '@eagle/contracts';
import { validateAgainstSchema } from '@eagle/contracts';
import { registerDataset, createTable } from './duckdb';

export const CODE_CAP_ID = 'eagle.code.run.v1';
export const CODE_TIME_LIMIT_MS = 10_000;
export const CODE_SIZE_LIMIT = 20_000;
export const CODE_OUTPUT_LIMIT = 1_000_000;
export const CODE_ROW_CAP = 5000;

// ─── Approval permits (audit P0-06) ──────────────────────────────────────────
// Model-authored code is UNTRUSTED. A human approves ONE exact payload — code
// + input tables — and that approval is a ONE-SHOT permit bound to its hash.
// There is no session-wide "approved" flag: every new proposal needs its own
// approval, and the boundary is enforced inside execute() itself, so EVERY
// invocation path (copilot loop, DAG plan node, execute-tool action, direct
// registry.invoke) is gated identically. A Web Worker is NOT a security
// sandbox for hostile code — the approval gate is the real boundary today.
const permits = new Set<string>();

async function codePayloadHash(code: string, inputTables?: unknown): Promise<string> {
  // normalize: no tables and empty tables are the same payload
  const tables = inputTables && typeof inputTables === 'object' && Object.keys(inputTables as object).length ? inputTables : null;
  const payload = JSON.stringify({ code, inputTables: tables });
  try {
    const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(payload));
    return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join('');
  } catch {
    return 'fnv:' + fnv1a(payload) + ':' + fnv1a(payload.split('').reverse().join(''));
  }
}
function fnv1a(s: string): string {
  let h = 0x811c9dc5;
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 0x01000193) >>> 0; }
  return h.toString(16);
}

/** Human approved THIS payload — issue a one-shot permit (consumed by the first execute). */
export async function issueCodePermit(code: string, inputTables?: Record<string, unknown>): Promise<string> {
  const h = await codePayloadHash(code, inputTables);
  permits.add(h);
  return h;
}
/** Drop every outstanding permit (workspace replacement, new session, user revoke). */
export function revokeCodePermits(): void { permits.clear(); }
/** Boundary check + consumption — true exactly once per issued permit. */
async function consumeCodePermit(code: string, inputTables?: unknown): Promise<boolean> {
  const h = await codePayloadHash(code, inputTables);
  return permits.delete(h);
}

export interface CodeRunInput {
  /** Function body over `tables` — must `return` an array of rows or {rows|value}. */
  code: string;
  /** Committed tables injected as row arrays (read-only copies, capped). */
  inputTables?: Record<string, Array<Record<string, unknown>>>;
  /** When set: rows land as a DuckDB table through the controlled CTAS path. */
  outputTable?: string;
}

export interface CodeRunOutput {
  rows?: Array<Record<string, unknown>>;
  value?: unknown;
  table?: string;
  truncated?: boolean;
}

export function validateUserCode(code: unknown): { ok: true } | { ok: false; reason: string } {
  if (typeof code !== 'string' || !code.trim()) return { ok: false, reason: 'code is required (E_BAD_INPUT)' };
  if (code.length > CODE_SIZE_LIMIT) return { ok: false, reason: `code exceeds the ${CODE_SIZE_LIMIT}-char sandbox cap (E_BAD_INPUT)` };
  return { ok: true };
}

export function capRows(rows: Array<Record<string, unknown>>): { rows: Array<Record<string, unknown>>; truncated: boolean } {
  if (rows.length <= CODE_ROW_CAP) return { rows, truncated: false };
  return { rows: rows.slice(0, CODE_ROW_CAP), truncated: true };
}

/** Minimal RFC-4180 CSV so the output lands in DuckDB with real types inference. */
export function rowsToCsv(rows: Array<Record<string, unknown>>): string {
  if (!rows.length) return '';
  const columns = [...rows.slice(0, 20).reduce<Set<string>>((acc, r) => { for (const k of Object.keys(r)) acc.add(k); return acc; }, new Set())];
  const cell = (v: unknown): string => {
    const s = v === null || v === undefined ? '' : typeof v === 'object' ? JSON.stringify(v) : String(v);
    return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  return [columns.join(','), ...rows.map((r) => columns.map((c) => cell(r[c])).join(','))].join('\n');
}

const WORKER_SRC = `
self.onmessage = function (e) {
  try {
    var dead = function () { throw new Error('network/DOM/storage are unavailable inside the code sandbox (E_SANDBOX)'); };
    ['fetch', 'XMLHttpRequest', 'WebSocket', 'EventSource', 'importScripts', 'indexedDB', 'open', 'caches'].forEach(function (name) {
      try {
        Object.defineProperty(self, name, { value: dead, writable: false, configurable: false });
      } catch (err) { /* not present in this runtime */ }
    });
    var fn = new Function('tables', '"use strict";' + e.data.code);
    var out = fn(Object.freeze(e.data.tables));
    self.postMessage({ ok: true, out: out === undefined ? null : out });
  } catch (err) {
    self.postMessage({ ok: false, error: String((err && err.message) || err) });
  }
};
`;

/** Run user code in a fresh sandboxed worker. Honest typed failures, never partial results. */
export function runCodeSandboxed(code: string, tables: Record<string, Array<Record<string, unknown>>>, timeoutMs = CODE_TIME_LIMIT_MS): Promise<unknown> {
  if (typeof Worker === 'undefined') {
    return Promise.reject(Object.assign(new Error('the code interpreter needs a browser worker environment (E_SANDBOX_UNAVAILABLE)'), { code: 'E_SANDBOX_UNAVAILABLE', recoverable: false }));
  }
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(new Blob([WORKER_SRC], { type: 'text/javascript' }));
    const w = new Worker(url);
    const done = (fn: () => void) => {
      clearTimeout(timer);
      w.terminate();
      URL.revokeObjectURL(url);
      fn();
    };
    const timer = setTimeout(() => done(() => reject(Object.assign(new Error(`code exceeded the ${timeoutMs}ms sandbox wall (E_TIMEOUT) — loops must terminate`), { code: 'E_TIMEOUT', recoverable: true }))), timeoutMs);
    w.onerror = (ev) => done(() => reject(Object.assign(new Error(`sandbox worker failed: ${String(ev.message ?? 'unknown')}`), { code: 'E_SANDBOX', recoverable: true })));
    w.onmessage = (ev) => {
      const data = ev.data as { ok: boolean; out?: unknown; error?: string };
      done(() => {
        if (!data.ok) reject(Object.assign(new Error(data.error ?? 'sandbox error (E_SANDBOX)'), { code: 'E_SANDBOX', recoverable: true }));
        else resolve(data.out);
      });
    };
    w.postMessage({ code, tables });
  });
}

/** Normalize a sandbox result into the honest CodeRunOutput shape. */
export function normalizeCodeOutput(out: unknown): CodeRunOutput {
  if (Array.isArray(out)) {
    const capped = capRows(out.filter((r) => r && typeof r === 'object') as Array<Record<string, unknown>>);
    return { rows: capped.rows, truncated: capped.truncated };
  }
  if (out && typeof out === 'object' && Array.isArray((out as { rows?: unknown }).rows)) {
    const o = out as { rows: Array<Record<string, unknown>>; value?: unknown; truncated?: boolean };
    const capped = capRows(o.rows);
    return { rows: capped.rows, value: o.value, truncated: capped.truncated };
  }
  return { value: out };
}

/**
 * The manifest. `effects: 'local-write'` ONLY because a named output table
 * lands through the ONE controlled write path (CTAS); without outputTable
 * the run is pure. Local keys required: none — the sandbox is local.
 */
export const codeRunCap: CapabilityManifest = {
  id: 'eagle.code.run.v1',
  version: '0.1.0',
  description: 'Run short sandboxed JavaScript over your committed tables (input: code as a function body over `tables`, inputTables from list_tables, optional outputTable). No network, no DOM, 10s wall, rows capped. approvalRequired — EVERY run needs a one-shot human approval of the exact code + tables payload; the model cannot approve it and a plan node cannot carry it.',
  category: 'code',
  tags: ['code', 'compute', 'transform', 'javascript', 'sandbox', 'interpreter'],
  inputSchema: {
    type: 'object',
    required: ['code'],
    properties: {
      code: { type: 'string', description: 'function body over `tables` — return an array of row objects, or {rows|value}' },
      inputTables: { type: 'object', description: 'table name → rows (build from list_tables output)' },
      outputTable: { type: 'string', description: 'save returned rows as this DuckDB table (controlled CTAS write)' },
    },
  },
  outputSchema: {
    type: 'object',
    properties: { rows: { type: 'array' }, value: {}, table: { type: 'string' }, truncated: { type: 'boolean' } },
  },
  accepts: ['table'],
  produces: ['table', 'application/json'],
  executionTarget: 'browser-worker',
  deterministic: false,
  cacheable: false,
  effects: 'local-write',
  timeoutMs: CODE_TIME_LIMIT_MS + 2000,
  async execute(input) {
    const { code, inputTables = {}, outputTable } = input as CodeRunInput;
    const v = validateUserCode(code);
    if (!v.ok) throw Object.assign(new Error(v.reason), { code: 'E_BAD_INPUT', recoverable: true });
    // APPROVAL BOUNDARY — enforced here, at the capability itself, so no
    // caller (loop, plan node, chip, direct invoke) can bypass it. The permit
    // is one-shot and bound to this exact code + tables.
    const approved = await consumeCodePermit(code, inputTables);
    if (!approved) {
      throw Object.assign(
        new Error('model-authored code is approval-gated: the user must approve THIS exact payload before it runs (E_APPROVAL_REQUIRED)'),
        { code: 'E_APPROVAL_REQUIRED', recoverable: true },
      );
    }
    // tables arrive as plain JSON — structured-clone safe, prototype-free
    let raw: unknown;
    try {
      raw = await runCodeSandboxed(code, JSON.parse(JSON.stringify(inputTables)));
    } catch (e) {
      throw e;
    }
    const normalized = normalizeCodeOutput(raw);
    const serialized = JSON.stringify(normalized.rows ?? normalized.value ?? null);
    if (serialized && serialized.length > CODE_OUTPUT_LIMIT) {
      throw Object.assign(new Error(`sandbox output exceeds the 1MB cap (E_OUTPUT_CAP) — aggregate or truncate inside the code`), { code: 'E_OUTPUT_CAP', recoverable: true });
    }
    if (outputTable && normalized.rows?.length) {
      const csv = rowsToCsv(normalized.rows);
      const { name: hashed } = await registerDataset(csv);
      const safe = outputTable.toLowerCase().replace(/[^a-z0-9_]/g, '_').replace(/^_+/, '') || 'code_output';
      const { name } = await createTable(safe, `SELECT * FROM ${hashed}`);
      return { ...normalized, table: name };
    }
    return normalized;
  },
  async validate(output) {
    const r = validateAgainstSchema(output, { type: 'object' }, 'code.run.check');
    const o = output as CodeRunOutput;
    return { valid: r.valid && (Array.isArray(o.rows) || o.value !== undefined), validator: 'code.run.check' };
  },
};
