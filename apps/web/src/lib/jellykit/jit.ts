/**
 * JellyKit JIT loader v2 — the EagleKit tool vocabulary (≈845 tools) registered
 * into the capability registry. Tools whose host module speaks a headless
 * contract (`calculate(input)`, `convert(text|file, options)`, `run(text, options)`)
 * execute right here; the rest register honestly as embed-only — execute says
 * so (E_KIT_EMBED) and the kit embed driver can open the real tool page, it
 * never fakes a result. Host modules are build-time allowlisted bundles under
 * /jellykit/hosts — never model-supplied URLs.
 */
import type { CapabilityManifest } from '@eagle/contracts';
import { resolveMediaFile, type FileResolver } from '../fileResolver';

const base = `${import.meta.env.BASE_URL}jellykit`;

type HostField = { kind: string; label: string; default?: unknown };
type HostContract = 'calculate' | 'convert' | 'run';
type HostIo = 'options' | 'text' | 'file';
type HostTool = {
  contract: HostContract;
  io: HostIo;
  call: (args: Record<string, unknown>, ctx: { signal?: AbortSignal }) => unknown;
  fields?: Record<string, HostField>;
};
type HostModule = { TOOLS: Record<string, HostTool> };
type HostIndexEntry = { contract: HostContract | 'domain' | 'none'; io: HostIo | null };
type HostIndex = Record<string, { tools: Record<string, HostIndexEntry> }>;
type MetaTool = {
  id: string;
  category: string;
  title: string;
  description: string;
  keywords?: string[];
  accepts?: { kinds?: string[] } | null;
  produces?: { kinds?: string[] } | null;
  shell?: string | null;
  heavy?: boolean;
};

const hostCache = new Map<string, HostModule>();

async function hostFor(category: string): Promise<HostModule | null> {
  if (hostCache.has(category)) return hostCache.get(category) ?? null;
  try {
    const mod = (await import(/* @vite-ignore */ `${base}/hosts/${category}.mjs`)) as HostModule;
    hostCache.set(category, mod);
    return mod;
  } catch {
    return null;
  }
}

function coerce(fields: HostTool['fields'] | undefined, input: Record<string, unknown>): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  if (!fields) return { ...input };
  for (const [name, f] of Object.entries(fields)) {
    const v = input[name] ?? f.default;
    out[name] = f.kind === 'number' ? Number(v) : f.kind === 'toggle' ? Boolean(v) : v;
  }
  return out;
}

function inputSchema(tool: HostTool | undefined, io: HostIo | null): CapabilityManifest['inputSchema'] {
  const properties: Record<string, unknown> = {};
  if (io === 'text') properties.text = { type: 'string', description: 'the text to process' };
  if (io === 'file') {
    properties.file = { type: 'object', description: 'raw File literal (DAG/studio path)' };
    properties.fileRef = { type: 'string', description: 'file reference from get_workspace_state; defaults to the active media' };
  }
  for (const [name, f] of Object.entries(tool?.fields ?? {})) {
    properties[name] =
      f.kind === 'number'
        ? { type: 'number', default: f.default, description: f.label }
        : f.kind === 'toggle'
          ? { type: 'boolean', default: f.default, description: f.label }
          : { type: 'string', description: f.label };
  }
  return { type: 'object', properties };
}


const CATEGORY_MAP: Record<string, CapabilityManifest['category']> = {
  business: 'data', calc: 'data', data: 'data',
  text: 'documents', pdf: 'documents', files: 'documents',
  image: 'images', media: 'media', social: 'media',
  code: 'code', security: 'code',
  design: 'viz',
};

let registration: Promise<{ total: number; headless: number }> | null = null;

/** Idempotent: registers the whole JellyKit vocabulary into the registry. */
export function ensureJellykitTools(
  register: (cap: CapabilityManifest) => void,
  has: (id: string) => boolean,
  resolveFile?: FileResolver,
): Promise<{ total: number; headless: number }> {
  registration ??= (async () => {
    const meta = (await import(/* @vite-ignore */ `${base}/hosts/meta.mjs`)).TOOLS as MetaTool[];
    const index = (await (await fetch(`${base}/hosts/index.json`)).json()) as HostIndex;
    // index is keyed by the EagleKit DIRECTORY category; the catalog category
    // can differ (e.g. cagr lives in calc/, but the catalog says business) —
    // execution always resolves through the DIRECTORY host.
    const slugCategory: Record<string, string> = {};
    for (const [cat, entry] of Object.entries(index)) for (const slug of Object.keys(entry.tools)) slugCategory[slug] = cat;
    let headless = 0;
    for (const t of meta) {
      if (has(t.id) || has(`${t.id}.v1`)) continue; // a richer local builtin already owns this tool
      const slug = t.id.split('.').pop() ?? '';
      const dirCategory = slugCategory[slug];
      const hostCategory = dirCategory ?? t.category;
      const cap: CapabilityManifest = {
        id: t.id,
        version: '0.2.0',
        description: `${t.title} — ${t.description}${dirCategory ? '' : ' [runs inside the embedded EagleKit app — call it through the kit embed, not headless]'}`,
        category: CATEGORY_MAP[t.category] ?? 'remote',
        tags: [
          'jellykit', 'eaglekit', t.category,
          ...(dirCategory ? ['headless'] : ['kit-embed']),
          ...(t.heavy ? ['heavy'] : []),
        ],
        inputSchema: { type: 'object' },
        outputSchema: { type: 'object' },
        accepts: t.accepts?.kinds?.length ? t.accepts.kinds : ['*'],
        produces: t.produces?.kinds?.length ? t.produces.kinds : ['*'],
        executionTarget: 'browser-main',
        deterministic: true,
        cacheable: true,
        effects: 'none',
        timeoutMs: 15000,
        kitEmbed: { category: t.category, slug },
        async execute(input, ctx) {
          if (!dirCategory) {
            throw Object.assign(
              new Error(`"${t.title}" runs inside the embedded EagleKit app — open it there (kit embed), it is not headless-executable (E_KIT_EMBED)`),
              { code: 'E_KIT_EMBED', recoverable: false, toolId: t.id },
            );
          }
          const mod = await hostFor(hostCategory);
          const tool = mod?.TOOLS?.[slug];
          if (!tool) throw Object.assign(new Error(`host module ${hostCategory} is missing this tool (E_HOST)`), { code: 'E_HOST', recoverable: false });
          const raw = (input ?? {}) as Record<string, unknown>;
          const opts = coerce(tool.fields, raw);
          let result: unknown;
          if (tool.io === 'file') {
            const file = resolveMediaFile(raw, resolveFile ?? (() => null));
            result = await tool.call({ ...opts, file }, { signal: ctx?.signal });
          } else if (tool.io === 'text') {
            const text = typeof raw.text === 'string' ? raw.text : '';
            result = await tool.call({ ...opts, text }, { signal: ctx?.signal });
          } else {
            result = await tool.call(opts, { signal: ctx?.signal });
          }
          return { tool: t.id, result };
        },
        async validate(output) {
          return { valid: output !== undefined && output !== null, validator: 'jellykit.jit' };
        },
      };
      if (dirCategory) {
        headless += 1;
        try {
          const mod = await hostFor(hostCategory);
          cap.inputSchema = inputSchema(mod?.TOOLS?.[slug], index[hostCategory]?.tools?.[slug]?.io ?? null);
        } catch { /* schema stays minimal — execution still coerces */ }
      }
      register(cap);
    }
    return { total: meta.length, headless };
  })();
  return registration;
}
