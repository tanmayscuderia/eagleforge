/**
 * EagleForge — feasibility view (FEAS-01/02, DERIVED edition).
 *
 * The old hand-written regex matrix (with its `op.*` chip ids) is gone —
 * every entry here is DERIVED from the capability registry through
 * lib/actionSpace. The model's sense of possibility can no longer drift
 * from the execution layer, because it IS the execution layer. No model
 * calls happen in this module.
 *
 * Availability vocabulary (resolved by the compiler from manifest fields):
 *   local     — runs fully offline in this browser, right now
 *   needs-key — works the moment the user connects the NAMED key class
 *   gateway   — requires the deployment's Eagle engine env (honest E_UNAVAILABLE otherwise)
 *   ui-only   — embed-only tool (no headless host); reachable through the kit embed capability, not direct execution
 */
import type { CapabilityRegistry } from '@eagle/capability-registry';
import type { CapabilityManifest } from '@eagle/contracts';
import type { FileKind } from './detect';
import { isTableKind, isDocumentKind } from './detect';
import { catalogBlock, resolveAsk, tierOf, unlockFor, type KeyContext, type Tier, type FeasibilityVerdict } from './actionSpace';

export type { FeasibilityVerdict, KeyContext };
export type Availability = Tier;

/** Providers whose key actually reaches the Fireworks STT upstream. */
export function fwUsableProvider(provider: string | undefined): boolean {
  return provider === 'fireworks' || provider === 'nexus' || provider === 'server';
}

/**
 * Credentials for executor-run nodes and direct capability calls — BYOK-first
 * exactly like the router and the direct STT call: a key the user added in the
 * browser travels to the proxy as the STT bearer (`sttKey`), so the call bills
 * THEIR quota; the deployment's env key is only the proxy's fallback when no
 * bearer arrives. Only a Fireworks-usable key travels here — a z.ai bearer
 * must never be sent to /fw/* (the proxy would silently fall back to the env
 * key). ONE rule for every non-router path (apps/api resolveUpstreamKey is the
 * server half).
 */
export function byokCredentials(cfg: { apiBase: string; provider: string; fireworksKey?: string }): { apiBase: string; eagleGatewayUrl: string; sttKey?: string } {
  const out: { apiBase: string; eagleGatewayUrl: string; sttKey?: string } = { apiBase: cfg.apiBase, eagleGatewayUrl: `${cfg.apiBase}/eagle` };
  if (cfg.fireworksKey && fwUsableProvider(cfg.provider)) out.sttKey = cfg.fireworksKey;
  return out;
}

export interface FeasibilityEntry {
  /** A REGISTERED capability id — never a hand-invented chip id. */
  id: string;
  label: string;
  availability: Tier;
  /** What unlocks a needs-key / gateway entry — shown to the user verbatim. */
  unlock?: string;
}

const TABLE_TAGS = ['data', 'table', 'sql', 'csv', 'aggregate', 'join', 'chart', 'viz', 'duckdb'];
const DOC_TAGS = ['documents', 'pdf', 'ocr', 'text', 'search', 'extract', 'understand'];
const KIND_TAGS: Partial<Record<FileKind, string[]>> = {
  audio: ['audio'],
  video: ['video'],
  image: ['image', 'vision', 'ocr'],
  zip: ['archive', 'zip', 'unpack'],
  gz: ['archive', 'zip', 'unpack'],
};

function tagsForKind(kind: FileKind): string[] {
  if (isTableKind(kind)) return TABLE_TAGS;
  if (isDocumentKind(kind)) return DOC_TAGS;
  return KIND_TAGS[kind] ?? [];
}

/** Kind-scoped honest matrix for one file kind — every id resolves in the registry. */
export function capabilitiesForKind(registry: CapabilityRegistry, kind: FileKind, keys: KeyContext): FeasibilityEntry[] {
  const tags = tagsForKind(kind);
  if (!tags.length) return [];
  return registry
    .all()
    .filter((c) => !c.tags.includes('jellykit') && c.tags.some((t) => tags.includes(t)))
    .map((c) => {
      const availability = tierOf(c, keys);
      return { id: c.id, label: c.description.split(/[.—]/)[0].trim(), availability, unlock: availability === 'needs-key' ? unlockFor(c) : undefined };
    });
}

/** Full honest block for the brief — derived catalog + what the user ingested. */
export function renderFeasibilityBlock(registry: CapabilityRegistry, kinds: FileKind[], keys: KeyContext): string {
  const ingestLine = kinds.length ? `INGESTED FILE KINDS: ${kinds.join(', ')}` : 'no ingestible file yet';
  return `${ingestLine}\n${catalogBlock(registry, keys)}`;
}

/** Deterministic possibility check — the copilot's `check_feasibility` oracle. No tokens, no execution. */
export function checkFeasibility(registry: CapabilityRegistry, ask: string, keys: KeyContext): FeasibilityVerdict {
  return resolveAsk(registry, ask, keys);
}

// ─── Capability options (the "what can I do with this file" surface) ──────

export interface CapabilitySuggestion {
  id: string;
  label: string;
  tier: Tier;
}

const TIER_RANK: Record<Tier, number> = { local: 0, 'needs-key': 1, gateway: 2, 'ui-only': 3 };

/**
 * The user-facing option list for ONE ingested file kind — DERIVED from the
 * registry (core kind caps first, then the headless JellyKit JIT subset).
 * The app renders these as selectable chips (user chooses) and the loop can
 * run the same ids automatically (one action space, two entry points).
 */
export function suggestCapabilities(registry: CapabilityRegistry, kind: FileKind, keys: KeyContext, limit = 6): CapabilitySuggestion[] {
  const tags = tagsForKind(kind);
  if (!tags.length) return [];
  const seen = new Set<string>();
  const out: CapabilitySuggestion[] = [];
  const push = (c: CapabilityManifest) => {
    if (seen.has(c.id)) return;
    seen.add(c.id);
    out.push({ id: c.id, label: c.description.split(/[.—]/)[0].trim(), tier: tierOf(c, keys) });
  };
  for (const c of registry.all().filter((cap) => !cap.tags.includes('jellykit') && cap.tags.some((t) => tags.includes(t)))) push(c);
  for (const c of registry.retrieve(kind === 'audio' || kind === 'video' || kind === 'image' ? kind : tags[0], { limit: 8 })) {
    if (c.tags.includes('jellykit') && !c.tags.includes('ui-only') && !c.tags.includes('kit-embed')) push(c);
  }
  return out.sort((a, b) => TIER_RANK[a.tier] - TIER_RANK[b.tier]).slice(0, limit);
}

