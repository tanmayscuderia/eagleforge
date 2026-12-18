/**
 * JellyKit JIT loader — the EagleKit tool vocabulary (845 tools) registered
 * into the capability registry. Tools whose host module ships the standard
 * `calculate(input) → Readout` contract are headless-executable NOW; the rest
 * register honestly as UI-only — execute explains where the tool lives, it
 * never fakes a result. Host modules are build-time allowlisted bundles under
 * /jellykit/hosts — never model-supplied URLs.
 */
import type { CapabilityManifest } from '@eagle/contracts';

const base = `${import.meta.env.BASE_URL}jellykit`;

type HostField = { kind: string; label: string; default?: unknown };
type HostTool = { run: (input: Record<string, unknown>) => unknown; fields?: Record<string, HostField> };
type HostModule = { TOOLS: Record<string, HostTool> };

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

function inputSchema(fields?: HostTool['fields']): CapabilityManifest['inputSchema'] {
  const properties: Record<string, unknown> = {};
  for (const [name, f] of Object.entries(fields ?? {})) {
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
): Promise<{ total: number; headless: number }> {
  registration ??= (async () => {
    const meta = (await import(/* @vite-ignore */ `${base}/hosts/meta.mjs`)).TOOLS as Array<{
      id: string;
      category: string;
      title: string;
      description: string;
    }>;
    const index = (await (await fetch(`${base}/hosts/index.json`)).json()) as Record<string, string[]>;
    // index is keyed by the EagleKit DIRECTORY category; the catalog category
    // can differ (e.g. cagr lives in calc/, but the catalog says business) —
    // execution always resolves through the DIRECTORY host.
    const slugCategory: Record<string, string> = {};
    for (const [cat, slugs] of Object.entries(index)) for (const s2 of slugs) slugCategory[s2] = cat;
    const headlessSlugs = new Set(Object.keys(slugCategory));
    let headless = 0;
    for (const t of meta) {
      if (has(t.id) || has(`${t.id}.v1`)) continue; // a richer local builtin already owns this tool
      const slug = t.id.split('.').pop() ?? '';
      const dirCategory = slugCategory[slug];
      const isExec = !!dirCategory;
      const hostCategory = dirCategory ?? t.category;
      const cap: CapabilityManifest = {
        id: t.id,
        version: '0.1.0',
        description: `${t.title} — ${t.description}${isExec ? '' : ' [UI-only in EagleKit — not headless-executable yet]'}`,
        category: CATEGORY_MAP[t.category] ?? 'remote',
        tags: ['jellykit', 'eaglekit', t.category, ...(isExec ? ['headless'] : ['ui-only'])],
        inputSchema: { type: 'object' },
        outputSchema: { type: 'object' },
        accepts: ['*'],
        produces: ['*'],
        executionTarget: 'browser-main',
        deterministic: true,
        cacheable: true,
        effects: 'none',
        timeoutMs: 15000,
        async execute(input) {
          if (!isExec) {
            throw Object.assign(new Error('This tool runs inside the EagleKit web app — not headless-executable yet (E_UI_ONLY).'), {
              code: 'E_UI_ONLY',
              recoverable: false,
            });
          }
          const mod = await hostFor(hostCategory);
          const tool = mod?.TOOLS?.[slug];
          if (!tool) throw Object.assign(new Error(`host module ${hostCategory} is missing this tool (E_HOST)`), { code: 'E_HOST', recoverable: false });
          const result = tool.run(coerce(tool.fields, (input ?? {}) as Record<string, unknown>));
          return { tool: t.id, result };
        },
        async validate(output) {
          return { valid: output !== undefined && output !== null, validator: 'jellykit.jit' };
        },
      };
      if (isExec) {
        // real input schema from the bundled options fields
        try {
          const mod = await hostFor(hostCategory);
          cap.inputSchema = inputSchema(mod?.TOOLS?.[slug]?.fields);
        } catch { /* schema stays minimal — execution still coerces */ }
        headless += 1;
      }
      register(cap);
    }
    return { total: meta.length, headless };
  })();
  return registration;
}
