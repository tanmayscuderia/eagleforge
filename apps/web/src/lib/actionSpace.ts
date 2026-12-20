/**
 * EagleForge — THE ACTION-SPACE COMPILER.
 *
 * The single source the agent reads about what it can do. EVERYTHING the
 * model sees — the catalog block in its brief, feasibility verdicts,
 * unknown-id guards, `list_capabilities` — is DERIVED from the capability
 * registry at runtime. No hand-maintained id lists exist anywhere: there
 * are no mirrors to drift, so a fake id like `op.audio.transcribe` is
 * structurally impossible to advertise again.
 *
 * Doctrine: the id vocabulary is CLOSED. Ids reach the model only through
 * this module's outputs (catalog, retrieve, tool results) — never prose.
 */
import type { CapabilityManifest } from '@eagle/contracts';
import type { CapabilityRegistry } from '@eagle/capability-registry';

export interface KeyContext {
  /** Any provider key reaches the model upstream (copilot, vision). */
  hasModelKey: boolean;
  /** Only a Fireworks-usable key reaches the STT/TTS upstream. */
  hasFireworksKey: boolean;
}

export type Tier = 'local' | 'needs-key' | 'gateway' | 'ui-only';

/** Availability of ONE capability resolved against THIS deployment's keys. */
export function tierOf(cap: CapabilityManifest, keys: KeyContext): Tier {
  if (cap.tags.includes('ui-only') || cap.tags.includes('kit-embed')) return 'ui-only';
  switch (cap.requires) {
    case 'gateway':
      return 'gateway';
    case 'fireworks-key':
      return keys.hasFireworksKey ? 'local' : 'needs-key';
    case 'model-key':
      return keys.hasModelKey ? 'local' : 'needs-key';
    default:
      // Remote-declared caps without an explicit requires are gateway-backed.
      return cap.executionTarget === 'server' || cap.executionTarget === 'mcp' ? 'gateway' : 'local';
  }
}

const TIER_LABEL: Record<Tier, string> = {
  local: 'EXECUTABLE NOW (registry ids — run_capability)',
  'needs-key': 'POSSIBLE — NEEDS A KEY (never attempt until connected)',
  gateway: 'GATEWAY-GATED (deployment env — honest E_UNAVAILABLE without it)',
  'ui-only': 'EMBED-ONLY (no headless logic — run via jellykit.embed.run.v1 {toolId}; honest E_KIT_ABSENT without the EagleKit app export)',
};

const UNLOCK_GATEWAY = 'Requires the deployment gateway env';

/** One honest line per capability: id — description [in: params]. */
export function describeCap(cap: CapabilityManifest, tier?: Tier): string {
  const props = (cap.inputSchema.properties ?? {}) as Record<string, unknown>;
  const params = Object.keys(props).slice(0, 6);
  const desc = shortDesc(cap);
  const head = `${cap.id} — ${desc}${params.length ? ` [in: ${params.join(', ')}]` : ''}`;
  const tail = tier === 'needs-key' ? ` [unlock: ${unlockFor(cap)}]` : tier === 'gateway' ? ' [gateway env]' : '';
  return head + tail;
}

const shortDesc = (cap: CapabilityManifest): string => cap.description.split(/[.—]/)[0].trim();

/** The ONE unlock sentence for a needs-key capability — names the right key class. */
export function unlockFor(cap: CapabilityManifest): string {
  if (cap.requires === 'fireworks-key') return 'Connect a FIREWORKS key in Model Access — this runs on the Fireworks upstream (a z.ai key does NOT unlock it)';
  if (cap.requires === 'model-key') return 'Connect any provider key in Model Access';
  return UNLOCK_GATEWAY;
}

const isJellykit = (cap: CapabilityManifest): boolean => cap.tags.includes('jellykit');
const isCallable = (cap: CapabilityManifest): boolean => !cap.tags.includes('ui-only') && !cap.tags.includes('kit-embed');

/**
 * Ids a model may NOT turn into plan nodes on THIS deployment (audit P0-05):
 * needs-key, gateway-gated and ui-only capabilities — derived from the SAME
 * tier resolver the catalog shows the model. `validateComposition` enforces
 * the list; a prompt line alone is not a rule.
 */
export function unplannableCapabilityIds(registry: CapabilityRegistry, keys: KeyContext): Set<string> {
  const out = new Set<string>();
  for (const c of registry.all()) {
    const t = tierOf(c, keys);
    if (t === 'needs-key' || t === 'gateway' || t === 'ui-only') out.add(c.id);
  }
  return out;
}

/**
 * The catalog block for the copilot brief — derived, compact, complete for
 * the core set; the 845-tool JellyKit universe is summarized with counts
 * (the model searches it with list_capabilities(query)).
 */
export function catalogBlock(registry: CapabilityRegistry, keys: KeyContext): string {
  const caps = registry.all();
  const core = caps.filter((c) => !isJellykit(c));
  const jelly = caps.filter(isJellykit);
  const jellyHeadless = jelly.filter(isCallable);
  const jellyUiOnly = jelly.filter((c) => !isCallable(c));

  const lines: string[] = ['CAPABILITY CATALOG (closed vocabulary — the ONLY valid capabilityIds):'];
  for (const tier of ['local', 'needs-key', 'gateway'] as const) {
    const group = core.filter((c) => tierOf(c, keys) === tier);
    if (!group.length) continue;
    lines.push(`${TIER_LABEL[tier]}:`);
    for (const c of group) lines.push(`  - ${describeCap(c, tier)}`);
  }
  if (jelly.length) {
    lines.push(
      `JELLYKIT UNIVERSE: ${jellyHeadless.length} headless-executable (real schemas — callable via run_capability) · ${jellyUiOnly.length} embed-only (run via jellykit.embed.run.v1 {toolId} — it mounts the real EagleKit tool page; honest E_KIT_ABSENT when the app export is not deployed). Find them: list_capabilities {query}.`,
    );
    const headSample = jellyHeadless.slice(0, 5).map((c) => c.id);
    if (headSample.length) lines.push(`  e.g. ${headSample.join(', ')}`);
  }
  lines.push('RULE: the id vocabulary is CLOSED — capability ids come ONLY from this catalog, list_capabilities, check_feasibility, or tool results. Inventing an id is a protocol violation.');
  return lines.join('\n');
}

export interface CapabilityListing {
  id: string;
  description: string;
  tier: Tier;
  inputs: string[];
  requires?: string;
}

/** The `list_capabilities` tool body — query → ranked shortlist; no query → the core set. */
export function listCapabilities(registry: CapabilityRegistry, query: string | undefined, keys: KeyContext, limit = 14): CapabilityListing[] {
  const caps = query && query.trim() ? registry.retrieve(query, { limit }) : registry.all().filter((c) => !isJellykit(c));
  return caps.map((c) => ({
    id: c.id,
    description: c.description.slice(0, 160),
    tier: tierOf(c, keys),
    inputs: Object.keys((c.inputSchema.properties ?? {}) as Record<string, unknown>).slice(0, 6),
    requires: c.requires,
  }));
}

export interface FeasibilityVerdict {
  verdict: 'now' | 'needs' | 'gateway' | 'ui-only' | 'unknown';
  id?: string;
  detail: string;
  alternatives: string[];
}

/**
 * The deterministic possibility oracle — retrieval over the REAL registry
 * (the same descriptions the model reads), availability resolved against
 * the deployment's keys. No regex matrix, no fake ids, no model calls.
 */
export function resolveAsk(registry: CapabilityRegistry, ask: string, keys: KeyContext): FeasibilityVerdict {
  const hits = registry.retrieve(ask, { limit: 5 });
  if (!hits.length) {
    return {
      verdict: 'unknown',
      detail:
        'No registered capability matches. The compose path adapts honestly: it builds the most useful workspace the data DOES support and says what it adapted — or plan.deferred names the gap.',
      alternatives: ['compose_workspace with the objective', 'check get_workspace_state first', 'list_capabilities to browse the inventory'],
    };
  }
  // KEYLESS PREFERENCE — when the best-known match is key-blocked but a top
  // hit can run fully local, the honest answer is the LOCAL path: it is
  // executable right now with zero keys.
  let top = hits[0];
  if (tierOf(top, keys) !== 'local') {
    const localHit = hits.find((c) => tierOf(c, keys) === 'local');
    if (localHit) top = localHit;
  }
  const tier = tierOf(top, keys);
  const alternatives = hits
    .filter((c) => c !== top)
    .slice(0, 3)
    .map((c) => `${c.id} (${shortDesc(c)} — ${tierOf(c, keys)})`);
  if (tier === 'local') {
    return { verdict: 'now', id: top.id, detail: `${top.id} — ${shortDesc(top)}. Executable right now via run_capability${top.tags.includes('local') ? ' (fully local, no key)' : ''}.`, alternatives };
  }
  if (tier === 'needs-key') {
    return { verdict: 'needs', id: top.id, detail: `${top.id} — possible, but ${unlockFor(top)}. Until then it will NOT be run and must NOT be attempted.`, alternatives };
  }
  if (tier === 'gateway') {
    return { verdict: 'gateway', id: top.id, detail: `${top.id} — ${shortDesc(top)}; ${UNLOCK_GATEWAY} (honest E_UNAVAILABLE otherwise).`, alternatives };
  }
  return { verdict: 'ui-only', id: top.id, detail: `${top.id} — no headless host; run it through jellykit.embed.run.v1 {toolId: '${top.id}'} (needs the EagleKit app export deployed, else honest E_KIT_ABSENT).`, alternatives };
}

/** Nearest REGISTERED ids for a failed/unknown id — did-you-mean from the registry itself. */
export function nearestIds(registry: CapabilityRegistry, badId: string, limit = 5): string[] {
  const words = badId.replace(/[._-]+/g, ' ').trim();
  const seen = new Set<string>([badId]);
  const out: string[] = [];
  for (const c of registry.retrieve(words, { limit: limit * 2 })) {
    if (!seen.has(c.id)) {
      seen.add(c.id);
      out.push(c.id);
    }
    if (out.length >= limit) break;
  }
  return out;
}

/**
 * The run_capability guard for UNKNOWN ids — honest failure with the real
 * inventory attached, so the loop self-corrects next turn instead of
 * guessing again. Returns null when the id resolves (run it).
 */
export function unknownCapabilitySummary(registry: CapabilityRegistry, id: string): string | null {
  if (registry.get(id)) return null;
  if (id.startsWith('op.')) {
    return `${id} is a UI-chip id, not a capability — it was retired from the model surface. Capability ids come ONLY from list_capabilities, check_feasibility, or the catalog. Call list_capabilities for the real inventory.`;
  }
  const alts = nearestIds(registry, id);
  return (
    `unknown capability "${id}" (E_UNKNOWN_CAPABILITY). The id vocabulary is CLOSED — ` +
    (alts.length ? `closest registered ids: ${alts.join(', ')}. ` : 'call list_capabilities to browse the inventory. ') +
    'Never re-attempt an id that is not in the catalog.'
  );
}
