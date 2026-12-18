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
 *   ui-only   — interactive-studio tool; visible, not plan-executable
 */
import type { CapabilityRegistry } from '@eagle/capability-registry';
import type { FileKind } from './detect';
import { isTableKind, isDocumentKind } from './detect';
import { catalogBlock, resolveAsk, tierOf, unlockFor, type KeyContext, type Tier, type FeasibilityVerdict } from './actionSpace';

export type { FeasibilityVerdict, KeyContext };
export type Availability = Tier;

/** Providers whose key actually reaches the Fireworks STT upstream. */
export function fwUsableProvider(provider: string | undefined): boolean {
  return provider === 'fireworks' || provider === 'nexus' || provider === 'server';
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
