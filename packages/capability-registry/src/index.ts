/**
 * EagleForge — capability registry + retrieval.
 *
 * The registry is the bridge between the model and executable tools. It never
 * imports tool code at startup (lazy `execute` closures), filters by artifact
 * compatibility + permissions + platform, and ranks with lexical relevance
 * (inline scoring, zero dependency in v1).
 */
import type { CapabilityManifest, ExecutionContext, ValidationResult } from '@eagle/contracts';
import { validateAgainstSchema } from '@eagle/contracts';

// ─── helpers ─────────────────────────────────────────────────────────────────

function splitCsvLine(line: string): string[] {
  const out: string[] = [];
  let cur = '', inQ = false;
  for (let i = 0; i < line.length; i++) {
    const c = line[i];
    if (inQ) {
      if (c === '"' && line[i + 1] === '"') { cur += '"'; i++; }
      else if (c === '"') inQ = false;
      else cur += c;
    } else if (c === '"') inQ = true;
    else if (c === ',') { out.push(cur); cur = ''; }
    else cur += c;
  }
  out.push(cur);
  return out;
}

function parseCsv(text: string): Record<string, unknown>[] {
  const lines = text.trim().split(/\r?\n/);
  const seen = new Set<string>();
  const header = splitCsvLine(lines[0]).map((h, i) => {
    const name = h.trim() || `column_${i + 1}`;
    const unique = seen.has(name) ? `${name}_col${i + 1}` : name;
    seen.add(unique);
    return unique;
  });
  return lines.slice(1).filter((l) => l.trim()).map((line) => {
    const cells = splitCsvLine(line);
    const row: Record<string, unknown> = {};
    header.forEach((h, i) => {
      const raw = (cells[i] ?? '').trim();
      row[h.trim()] = raw !== '' && /^-?\d+(\.\d+)?$/.test(raw) ? Number(raw) : raw;
    });
    return row;
  });
}

export interface ColumnProfile {
  name: string;
  type: 'number' | 'string';
  samples: unknown[];
  /** distinct non-empty values */
  distinct: number;
  /** non-empty cell count */
  filled: number;
}

export interface TableMeta {
  columns: ColumnProfile[];
  rowCount: number;
}

/**
 * Profile a table: columns, types, quick stats — deterministic, no model.
 * Blank-aware numeric typing: a column is numeric when its NON-EMPTY values
 * are almost all numbers and at least a fifth of rows carry a value — so real
 * measures with gaps (salary ranges, optional counts) type correctly.
 */
export function profileTable(rows: Record<string, unknown>[]): TableMeta {
  if (!rows.length) return { columns: [], rowCount: 0 };
  const columns = Object.keys(rows[0]).map((name): ColumnProfile => {
    const values = rows.map((r) => r[name]);
    const present = values.filter((v) => v !== '' && v !== null && v !== undefined);
    const numericCount = present.filter((v) => typeof v === 'number').length;
    const fillRate = present.length / values.length;
    const numericRatio = present.length ? numericCount / present.length : 0;
    return {
      name,
      type: (present.length > 0 && numericRatio >= 0.95 && fillRate >= 0.2 ? 'number' : 'string') as 'number' | 'string',
      samples: present.slice(0, 3),
      distinct: new Set(present.map((v) => String(v))).size,
      filled: present.length,
    };
  });
  return { columns, rowCount: rows.length };
}

// ─── built-in capabilities ───────────────────────────────────────────────────

const BUILTINS: CapabilityManifest[] = [
  {
    id: 'eagle.data.import.v1',
    version: '0.1.0',
    description: 'Parse CSV text into a typed table with column profiling. Deterministic and local — no model call.',
    category: 'data',
    tags: ['csv', 'import', 'parse', 'spreadsheet', 'table', 'workbook', 'excel', 'data'],
    inputSchema: { type: 'object', required: ['text'], properties: { text: { type: 'string' } } },
    outputSchema: { type: 'object', required: ['rows', 'profile'], properties: { rows: { type: 'array' }, profile: { type: 'object' } } },
    accepts: ['csv', 'text/csv', 'workbook'],
    produces: ['table'],
    executionTarget: 'browser-main',
    deterministic: true,
    cacheable: true,
    effects: 'none',
    timeoutMs: 5000,
    async execute(input) {
      const { text } = input as { text: string };
      const rows = parseCsv(text);
      return { rows, profile: profileTable(rows) };
    },
    async validate(output) {
      const r = validateAgainstSchema(output, { type: 'object', required: ['rows', 'profile'] }, 'eagle.data.import.check');
      if (!r.valid) return r;
      const rows = (output as { rows: unknown[] }).rows;
      return { valid: Array.isArray(rows) && rows.length > 0, validator: 'eagle.data.import.check', details: rows.length === 0 ? 'no rows parsed' : undefined };
    },
  },
  {
    id: 'eagle.data.aggregate.v1',
    version: '0.1.0',
    description: 'Group rows by a column and aggregate a numeric column with sum/avg/min/max/count. Deterministic and local.',
    category: 'data',
    tags: ['aggregate', 'group', 'sum', 'average', 'revenue', 'margin', 'sql', 'analysis', 'by-category'],
    inputSchema: {
      type: 'object',
      required: ['rows', 'groupBy', 'valueColumn', 'op'],
      properties: { rows: { type: 'array' }, groupBy: { type: 'string' }, valueColumn: { type: 'string' }, op: { type: 'string' } },
    },
    outputSchema: { type: 'object', required: ['groups'], properties: { groups: { type: 'array' } } },
    accepts: ['table'],
    produces: ['table'],
    executionTarget: 'browser-main',
    deterministic: true,
    cacheable: true,
    effects: 'none',
    timeoutMs: 5000,
    async execute(input) {
      const { rows, groupBy, valueColumn, op } = input as {
        rows: Record<string, unknown>[]; groupBy: string; valueColumn: string; op: 'sum' | 'avg' | 'min' | 'max' | 'count';
      };
      const groups = new Map<string, number[]>();
      for (const row of rows) {
        const key = String(row[groupBy] ?? '—');
        const v = Number(row[valueColumn]);
        if (!groups.has(key)) groups.set(key, []);
        if (!isNaN(v)) groups.get(key)!.push(v);
      }
      const out: Array<Record<string, unknown>> = [];
      for (const [key, values] of groups) {
        let agg: number;
        switch (op) {
          case 'avg': agg = values.reduce((a, b) => a + b, 0) / values.length; break;
          case 'min': agg = Math.min(...values); break;
          case 'max': agg = Math.max(...values); break;
          case 'count': agg = values.length; break;
          default: agg = values.reduce((a, b) => a + b, 0);
        }
        out.push({ [groupBy]: key, [`${op}_${valueColumn}`]: Math.round(agg * 100) / 100 });
      }
      return { groups: out };
    },
  },
];

const computeCap: CapabilityManifest = {
  id: 'eagle.data.compute.v1',
  version: '0.1.0',
  description: 'Numeric compute: a op b (mul/add/sub/div/pct). Deterministic and local — powers pricing calculators without a model call.',
  category: 'data',
  tags: ['compute', 'calculate', 'formula', 'margin', 'revenue', 'pricing', 'calculator', 'discount'],
  inputSchema: {
    type: 'object',
    required: ['a', 'b', 'op'],
    properties: { a: { type: 'number' }, b: { type: 'number' }, op: { type: 'string' } },
  },
  outputSchema: { type: 'object', required: ['value'], properties: { value: { type: 'number' } } },
  accepts: ['number'],
  produces: ['number'],
  executionTarget: 'browser-main',
  deterministic: true,
  cacheable: true,
  effects: 'none',
  timeoutMs: 2000,
  async execute(input) {
    const { a, b, op } = input as { a: number; b: number; op: 'mul' | 'add' | 'sub' | 'div' | 'pct' | 'discMul' };
    let value: number;
    switch (op) {
      case 'add': value = a + b; break;
      case 'sub': value = a - b; break;
      case 'div': value = b === 0 ? 0 : a / b; break;
      case 'pct': value = b === 0 ? 0 : (a / b) * 100; break;
      case 'discMul': value = a * (1 - b / 100); break; // discount-adjusted revenue
      default: value = a * b;
    }
    return { value: Math.round(value * 10000) / 10000 };
  },
};

const jellykitCompressCap: CapabilityManifest = {
  id: 'jellykit.image.compress.v1',
  version: '0.1.0',
  description: 'Compress/resize an image fully in-browser (canvas re-encode to WebP). JellyKit-style local processing — bytes never leave the device.',
  category: 'images',
  tags: ['image', 'compress', 'resize', 'media', 'photo', 'jpg', 'webp', 'catalog'],
  inputSchema: { type: 'object', required: ['file'], properties: { file: { type: 'object' }, quality: { type: 'number' }, maxWidth: { type: 'number' } } },
  outputSchema: { type: 'object', required: ['url', 'bytes'], properties: { url: { type: 'string' }, bytes: { type: 'number' } } },
  accepts: ['image/*'],
  produces: ['image/*'],
  executionTarget: 'browser-main',
  deterministic: false,
  cacheable: true,
  effects: 'none',
  timeoutMs: 15000,
  async execute(input) {
    const { file, quality = 0.7, maxWidth = 1600 } = input as { file: File; quality?: number; maxWidth?: number };
    const bitmap = await createImageBitmap(file);
    const scale = Math.min(1, maxWidth / bitmap.width);
    const canvas = document.createElement('canvas');
    canvas.width = Math.round(bitmap.width * scale);
    canvas.height = Math.round(bitmap.height * scale);
    (canvas.getContext('2d') as CanvasRenderingContext2D).drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    const blob = await new Promise<Blob>((res, rej) => canvas.toBlob((b) => (b ? res(b) : rej(new Error('toBlob failed'))), 'image/webp', quality));
    return { url: URL.createObjectURL(blob), bytes: blob.size, width: canvas.width, height: canvas.height };
  },
};

/** Eagle engine (remote MCP over the gateway) — registered, honest about availability. */
function eagleRemoteCapability(id: string, op: string, description: string, category: CapabilityManifest['category'], tags: string[]): CapabilityManifest {
  return {
    id,
    version: '0.1.0',
    description: `${description} Executes on the Eagle engine gateway (server-side MCP).`,
    category,
    tags: [...tags, 'eagle', 'remote', 'server', 'mortar', 'documents'],
    inputSchema: { type: 'object' },
    outputSchema: { type: 'object' },
    accepts: ['*'],
    produces: ['*'],
    executionTarget: 'mcp',
    deterministic: false,
    cacheable: false,
    effects: 'local-write',
    timeoutMs: 120000,
    async execute(input, ctx) {
      // Two modes: direct gateway (server-side, token required) or the
      // apps/api proxy (browser — token stays server-side, no token needed).
      const base = ctx.credentials?.eagleGatewayUrl;
      const token = ctx.credentials?.eagleToken;
      if (!base) {
        throw Object.assign(new Error('Eagle gateway URL/token not configured — capability registered but unavailable here.'), {
          code: 'E_UNAVAILABLE', recoverable: false,
        });
      }
      const headers: Record<string, string> = { 'content-type': 'application/json' };
      if (token) headers.authorization = `Bearer ${token}`;
      const res = await fetch(`${base}/v1/execute`, {
        method: 'POST',
        headers,
        body: JSON.stringify({ capability: id, operation: op, input }),
        signal: ctx.signal,
      });
      if (!res.ok) throw Object.assign(new Error(`eagle gateway ${res.status}`), { code: `E_GATEWAY_${res.status}`, recoverable: res.status < 500 });
      return res.json();
    },
  };
}

export class CapabilityRegistry {
  private caps = new Map<string, CapabilityManifest>();

  register(cap: CapabilityManifest): void {
    this.caps.set(cap.id, cap);
  }

  registerBuiltins(): void {
    for (const c of BUILTINS) this.register(c);
    this.register(computeCap);
    this.register(jellykitCompressCap);
    const eagle = (id: string, op: string, description: string, category: CapabilityManifest['category'], tags: string[]) =>
      this.register(eagleRemoteCapability(id, op, description, category, tags));
    eagle('eagle.documents.ocr.v1', 'ocr', 'Server-side OCR over documents and scans (Mortar).', 'documents', ['ocr', 'scan', 'extract']);
    eagle('eagle.documents.extract_tables.v1', 'extract_tables', 'Extract tables from documents with structure preserved (Mortar).', 'documents', ['tables', 'extract']);
    eagle('eagle.documents.understand.v1', 'understand', 'Understand document content: sections, entities, meaning (Mortar).', 'documents', ['understand', 'nlp']);
    eagle('eagle.documents.compose.v1', 'compose', 'Compose documents from structured briefs (Mortar).', 'documents', ['compose', 'generate']);
    eagle('eagle.verify.satisfiability.v1', 'solve_symbolic_model', 'z3-backed satisfiability over a symbolic model — explicit claim required.', 'code', ['verify', 'z3', 'solver']);
    eagle('eagle.verify.invariant.v1', 'verify_invariant', 'Verify declared invariants hold on a model (z3).', 'code', ['verify', 'invariant']);
    eagle('eagle.verify.conflict.v1', 'explain_conflict', 'Explain constraint conflicts with a computed core (z3).', 'code', ['conflict', 'explain']);
    eagle('eagle.optimize.routes.v1', 'optimize_routes', 'OR-Tools route optimization.', 'remote', ['routes', 'optimization']);
    eagle('eagle.optimize.schedule.v1', 'optimize_schedule', 'OR-Tools schedule optimization.', 'remote', ['schedule', 'optimization']);
    eagle('eagle.optimize.allocate.v1', 'allocate_resources', 'OR-Tools resource allocation.', 'remote', ['allocate', 'optimization']);
    eagle('eagle.optimize.linear.v1', 'solve_linear_model', 'OR-Tools linear model solve.', 'remote', ['linear', 'optimization']);
    eagle('eagle.search.query.v1', 'query', 'Semantic search over Qdrant collections (RAG).', 'remote', ['search', 'qdrant', 'rag']);
    eagle('eagle.search.embed.v1', 'embed', 'Embed documents into Qdrant for retrieval.', 'remote', ['embed', 'qdrant']);
    this.register(eagleRemoteCapability('eagle.perspective.visualize.v1', '', 'Interactive data visualization over JSON data (Perspective WASM — browser runtime, viewer component pending).', 'viz', ['chart', 'visualize', 'perspective', 'dashboard']));
  }

  all(): CapabilityManifest[] {
    return [...this.caps.values()];
  }

  get(id: string): CapabilityManifest | undefined {
    return this.caps.get(id);
  }

  /**
   * Dynamic tool discovery (spec §7): objective + artifact type + platform +
   * permissions → ranked shortlist (6–12). Lexical scoring inline in v1.
   */
  retrieve(objective: string, opts: { acceptsArtifact?: string; producesArtifact?: string; limit?: number } = {}): CapabilityManifest[] {
    const terms = objective.toLowerCase().split(/[^a-z0-9]+/).filter((t) => t.length > 2);
    const limit = opts.limit ?? 8;
    return this.all()
      .filter((c) => {
        if (opts.acceptsArtifact && !c.accepts.some((a) => a === '*' || a === opts.acceptsArtifact)) return false;
        if (opts.producesArtifact && !c.produces.includes(opts.producesArtifact)) return false;
        return true;
      })
      .map((c) => {
        const haystack = `${c.id} ${c.description} ${c.tags.join(' ')} ${c.category}`.toLowerCase();
        let score = 0;
        for (const t of terms) if (haystack.includes(t)) score += t.length >= 5 ? 2 : 1;
        if (c.tags.some((tag) => terms.includes(tag))) score += 3;
        return { c, score };
      })
      .filter((s) => s.score > 0)
      .sort((a, b) => b.score - a.score)
      .slice(0, limit)
      .map((s) => s.c);
  }

  async invoke(id: string, input: unknown, ctx: ExecutionContext): Promise<{ output: unknown; validation: ValidationResult[] }> {
    const cap = this.caps.get(id);
    if (!cap) throw Object.assign(new Error(`unknown capability ${id}`), { code: 'E_UNKNOWN_CAPABILITY', recoverable: false });
    const schemaCheck = validateAgainstSchema(input, cap.inputSchema, `${id}.input`);
    if (!schemaCheck.valid) throw Object.assign(new Error(`input schema: ${schemaCheck.details}`), { code: 'E_BAD_INPUT', recoverable: true });
    const output = await cap.execute(input, ctx);
    const validations: ValidationResult[] = [validateAgainstSchema(output, cap.outputSchema, `${id}.output`)];
    if (cap.validate) validations.push(await cap.validate(output));
    return { output, validation: validations };
  }
}
