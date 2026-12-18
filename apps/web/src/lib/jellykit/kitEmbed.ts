/**
 * Kit embed driver — the EagleForge half of the EagleKit bridge.
 *
 * The EagleKit static export (Next.js `output: 'export'`) is served same-origin
 * under `${BASE_URL}jellykit/app/<category>/<slug>/`. This driver runs a tool
 * page inside a hidden iframe and speaks the small postMessage protocol the
 * page implements (`src/lib/kit-bridge.ts` over there): hand it input, take
 * the outputs back. Plain data only, same-origin checked on every message,
 * and the URL is assembled ONLY from build-time allowlisted parts — the
 * category/slug come from the capability registry's `kitEmbed` field, which
 * the JIT wrote from the bundled catalog, never from model output.
 *
 * When the export is not deployed (CI, fresh checkout), every call says so
 * honestly with E_KIT_ABSENT — nothing here fakes a result.
 */
import type { FileResolver } from '../fileResolver';

const kitBase = `${import.meta.env.BASE_URL}jellykit/app`;

/** Plain-data file shape the bridge protocol speaks. */
export type KitFile = { name: string; type?: string; data: ArrayBuffer };

export type KitRunInput = {
  category: string;
  slug: string;
  text?: string;
  values?: Record<string, unknown>;
  files?: File[];
  signal?: AbortSignal;
  timeoutMs?: number;
  /** Mount the iframe VISIBLE inside this element (the kit card) instead of offscreen. */
  container?: HTMLElement | null;
};

export type KitRunOutput = {
  text?: string;
  files: File[];
  readout?: unknown;
};

type MessageToParent =
  | { v: number; source: 'kit'; type: 'kit:ready' }
  | { v: number; source: 'kit'; type: 'kit:ack'; runId: string }
  | { v: number; source: 'kit'; type: 'kit:outputs'; runId?: string; files?: KitFile[]; text?: string; readout?: unknown; error?: string };

function sameOrigin(event: MessageEvent): boolean {
  return event.origin === window.location.origin;
}

/** The tool page URL — allowlisted parts only, same origin by construction. */
function pageUrl(category: string, slug: string): string {
  const safeCategory = encodeURIComponent(category);
  const safeSlug = encodeURIComponent(slug);
  return `${kitBase}/${safeCategory}/${safeSlug}/`;
}

/** Same as pageUrl but exported for the visible kit card (still allowlist-only). */
export function kitPageUrl(category: string, slug: string): string {
  return pageUrl(category, slug);
}

type KitIndexShape = Record<string, { tools: Record<string, unknown> }>;
type KitMetaShape = { TOOLS: Array<{ id: string; category: string }> };

let embedIndexCache: Promise<KitIndexShape | null> | null = null;
let embedMetaCache: Promise<KitMetaShape | null> | null = null;

function loadEmbedIndex(): Promise<KitIndexShape | null> {
  embedIndexCache ??= (async () => {
    try {
      const res = await fetch(`${import.meta.env.BASE_URL}jellykit/hosts/index.json`);
      return res.ok ? ((await res.json()) as KitIndexShape) : null;
    } catch {
      return null;
    }
  })();
  return embedIndexCache;
}

function loadEmbedMeta(): Promise<KitMetaShape | null> {
  embedMetaCache ??= (async () => {
    try {
      return (await import(/* @vite-ignore */ `${import.meta.env.BASE_URL}jellykit/hosts/meta.mjs`)) as KitMetaShape;
    } catch {
      return null;
    }
  })();
  return embedMetaCache;
}

/**
 * Resolves a kit tool id to its embeddable page — the same build-time
 * allowlist the JIT registers from (hosts index for the DIRECTORY category,
 * bundled catalog for the rest). Never trust a caller-supplied URL: the card
 * names a tool, this names its page.
 */
export async function resolveKitEmbed(toolId: string): Promise<{ category: string; slug: string } | null> {
  const slug = toolId.split('.').pop() ?? '';
  if (!slug) return null;
  const index = await loadEmbedIndex();
  if (index) {
    for (const [dirCategory, entry] of Object.entries(index)) {
      if (entry?.tools && slug in entry.tools) return { category: dirCategory, slug };
    }
  }
  const meta = await loadEmbedMeta();
  const entry = meta?.TOOLS?.find((t) => t.id === toolId || t.id === `${toolId}.v1`);
  if (entry) return { category: entry.category, slug: entry.id.split('.').pop() ?? slug };
  return null;
}

let availability: Promise<boolean> | null = null;

/**
 * Runs one EagleKit tool page headlessly through the embed bridge: mounts a
 * hidden iframe, waits for the page to announce readiness, sends the input,
 * and resolves with whatever the page posts back. Rejects with coded errors —
 * never resolves a fabricated result.
 */
export function runKitTool(input: KitRunInput): Promise<KitRunOutput> {
  const { category, slug, signal, timeoutMs = 60000 } = input;
  const runId = `kitrun-${Date.now()}-${++runCounter}`;
  return (async () => {
    if (!(await kitAppAvailable())) {
      throw Object.assign(
        new Error('the EagleKit app export is not deployed beside this build — headless kit tools still work, embed runs need the app (E_KIT_ABSENT)'),
        { code: 'E_KIT_ABSENT', recoverable: false },
      );
    }
    const iframe = document.createElement('iframe');
    iframe.src = pageUrl(category, slug);
    iframe.title = 'EagleKit tool';
    if (input.container) {
      iframe.style.cssText = 'width:100%;height:100%;border:0;background:transparent;';
      input.container.appendChild(iframe);
    } else {
      iframe.setAttribute('aria-hidden', 'true');
      iframe.style.cssText = 'position:absolute;width:0;height:0;border:0;left:-9999px;';
      document.body.appendChild(iframe);
    }

    // Every phase registers a remover; cleanup tears all of them down.
    const removers: Array<() => void> = [];
    const cleanup = () => {
      for (const remove of removers.splice(0)) remove();
      iframe.remove();
    };
    const cancel = () => Object.assign(new Error('kit embed run cancelled'), { code: 'E_CANCELLED', recoverable: false });

    // Phase 1 — readiness. A `load` prompts with kit:ping; the page answers
    // kit:ready. Either side of the handshake times out honestly.
    await new Promise<void>((resolve, reject) => {
      const timer = window.setTimeout(() => {
        cleanup();
        reject(Object.assign(new Error(`kit page for ${category}/${slug} never announced readiness (E_KIT_TIMEOUT)`), { code: 'E_KIT_TIMEOUT', recoverable: false }));
      }, timeoutMs);
      function onLoad() {
        iframe.contentWindow?.postMessage({ v: 1, source: 'eagleforge', type: 'kit:ping' }, window.location.origin);
      }
      function onReadyMessage(event: MessageEvent) {
        if (!sameOrigin(event) || event.source !== iframe.contentWindow) return;
        const data = event.data as MessageToParent;
        if (!data || data.source !== 'kit' || data.type !== 'kit:ready') return;
        window.clearTimeout(timer);
        iframe.removeEventListener('load', onLoad);
        resolve();
      }
      const onAbort = () => {
        cleanup();
        reject(cancel());
      };
      removers.push(() => {
        window.clearTimeout(timer);
        iframe.removeEventListener('load', onLoad);
        window.removeEventListener('message', onReadyMessage);
        signal?.removeEventListener('abort', onAbort);
      });
      iframe.addEventListener('load', onLoad);
      window.addEventListener('message', onReadyMessage);
      signal?.addEventListener('abort', onAbort, { once: true });
    });

    const files: KitFile[] = await Promise.all(
      (input.files ?? []).map(async (f) => ({ name: f.name, type: f.type, data: await f.arrayBuffer() })),
    );

    // Phase 2 — the run. The page acks, then posts kit:outputs; that message
    // (for our runId) settles the promise. kit:ack is informational.
    return new Promise<KitRunOutput>((resolve, reject) => {
      const timer = window.setTimeout(() => {
        cleanup();
        reject(Object.assign(new Error(`kit page for ${category}/${slug} did not return outputs within ${timeoutMs}ms (E_KIT_TIMEOUT)`), { code: 'E_KIT_TIMEOUT', recoverable: false }));
      }, timeoutMs);
      function onMessage(event: MessageEvent) {
        if (!sameOrigin(event) || event.source !== iframe.contentWindow) return;
        const data = event.data as MessageToParent;
        if (!data || data.source !== 'kit' || data.type !== 'kit:outputs') return;
        if (data.runId && data.runId !== runId) return; // a stray page, not our run
        window.clearTimeout(timer);
        cleanup();
        if (data.error) {
          reject(Object.assign(new Error(`kit tool failed: ${data.error}`), { code: 'E_KIT_TOOL', recoverable: false }));
          return;
        }
        const outFiles = (data.files ?? []).map((f) => new File([f.data], f.name, { type: f.type || 'application/octet-stream' }));
        resolve({ text: data.text, files: outFiles, readout: data.readout });
      }
      const onAbort = () => {
        cleanup();
        reject(cancel());
      };
      removers.push(() => {
        window.clearTimeout(timer);
        window.removeEventListener('message', onMessage);
        signal?.removeEventListener('abort', onAbort);
      });
      window.addEventListener('message', onMessage);
      signal?.addEventListener('abort', onAbort, { once: true });
      iframe.contentWindow?.postMessage(
        {
          v: 1,
          source: 'eagleforge',
          type: 'kit:input',
          runId,
          ...(files.length ? { files } : {}),
          ...(input.text !== undefined ? { text: input.text } : {}),
          ...(input.values ? { values: input.values } : {}),
          run: true,
        },
        window.location.origin,
      );
    });
  })();
}

/** Convenience for capability execute(): resolves a fileRef through the resolver. */
export async function kitFilesFromRef(fileRef: string | undefined, resolveFile: FileResolver): Promise<File[]> {
  if (!fileRef) return [];
  const file = resolveFile(fileRef);
  return file ? [file] : [];
}

/** Is the EagleKit export deployed next to us? Checked once, cached.
 *  Probes the marker file the installer writes — the app root would be
 *  SPA-fallback-served (200 + index.html) by the dev/preview server and
 *  false-positive. The marker must parse AND carry kitExport:true. */
export function kitAppAvailable(): Promise<boolean> {
  availability ??= (async () => {
    try {
      const res = await fetch(`${kitBase}/kit-export.json`, { cache: 'no-store' });
      if (!res.ok) return false;
      const body = (await res.json()) as { kitExport?: boolean };
      return body?.kitExport === true;
    } catch {
      return false;
    }
  })();
  return availability;
}

/** Test hook — availability is cached process-wide. */
export function resetKitAvailabilityForTests(): void {
  availability = null;
}

let runCounter = 0;
