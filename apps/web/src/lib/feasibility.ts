/**
 * EagleForge — feasibility matrix (FEAS-01/FEAS-02).
 *
 * DETERMINISTIC ground truth for "what is possible with this file, here".
 * The model never guesses availability: it reads the rendered block in the
 * compose packet (or asks `check_feasibility`) and plans ONLY what is
 * executable — everything else goes into plan.deferred with the honest
 * reason + nearest alternative. No model calls happen in this module.
 *
 * Availability vocabulary:
 *   local    — runs fully offline in this browser, right now
 *   needs-key— works the moment the user connects the named key
 *   gateway  — requires the deployment's Eagle engine env (honest E_UNAVAILABLE otherwise)
 *   ui-only  — interactive-studio tool (JellyKit universe); visible, not plan-executable
 */
import type { FileKind } from './detect';
import { isTableKind, isDocumentKind } from './detect';

export type Availability = 'local' | 'needs-key' | 'gateway' | 'ui-only';

export interface FeasibilityEntry {
  /** Registry capability id where one exists; a dotted op id for chip-level local ops. */
  id: string;
  label: string;
  availability: Availability;
  /** What unlocks a needs-key / gateway entry — shown to the user verbatim. */
  unlock?: string;
  /** Natural-language ask patterns this entry answers (deterministic matching). */
  match?: RegExp;
}

export interface FeasibilityContext {
  /** A Fireworks-usable model key exists (BYOK fw/nexus or server-held). */
  hasModelKey: boolean;
}

/** Providers whose key actually reaches the Fireworks STT upstream. */
export function fwUsableProvider(provider: string | undefined): boolean {
  return provider === 'fireworks' || provider === 'nexus' || provider === 'server';
}

const TABLE_ENTRIES: FeasibilityEntry[] = [
  { id: 'eagle.data.import.v1', label: 'Profile + ingest the table', availability: 'local', match: /\b(profile|ingest|import|read|open|load)\b/ },
  { id: 'eagle.data.sql.v1', label: 'Query it with read-only SQL (local DuckDB)', availability: 'local', match: /\b(sql|query|select|filter|group by|where)\b/ },
  { id: 'eagle.data.aggregate.v1', label: 'Group / aggregate / count', availability: 'local', match: /\b(aggregate|group|sum|count|average|mean|total|breakdown)\b/ },
  { id: 'eagle.data.compute.v1', label: 'Derived math columns (margin, deltas, ratios)', availability: 'local', match: /\b(margin|profit|discount|ratio|delta|percent|compute|calculate|derive)\b/ },
  { id: 'eagle.data.join.v1', label: 'Join with a second table on a shared key', availability: 'local', match: /\b(join|merge|combine|vlookup)\b/ },
  { id: 'eagle.data.import_table.v1', label: 'Import into the workspace DuckDB catalog', availability: 'local', match: /\b(import_table|create table|catalog)\b/ },
  { id: 'op.chart', label: 'Chart / pivot / export the result', availability: 'local', match: /\b(chart|graph|plot|pie|bar|line|pivot|export|download)\b/ },
];

const DOC_ENTRIES: FeasibilityEntry[] = [
  { id: 'eagle.document.extract.v1', label: 'Extract text + structure (local parser)', availability: 'local', match: /\b(extract|parse|pages|words)\b/ },
  { id: 'op.doc.ocr', label: 'OCR scanned pages (local, on-device)', availability: 'local', match: /\b(ocr|scanned|scan|searchable)\b/ },
  { id: 'op.doc.understand', label: 'Summarize / extract takeaways + entities', availability: 'needs-key', unlock: 'Connect a model key in Model Access', match: /\b(summar|takeaway|entity|understand|key points|tl;?dr)\b/ },
  { id: 'eagle.search.query.v1', label: 'Semantic search across indexed documents', availability: 'gateway', unlock: 'Deployment env (Eagle gateway) — honestly E_UNAVAILABLE without it', match: /\b(semantic search|retrieve|search.*documents)\b/ },
];

const AUDIO_ENTRIES: FeasibilityEntry[] = [
  { id: 'jellykit.audio.analyze.v1', label: 'Waveform, loudness, speech-ratio profile', availability: 'local', match: /\b(waveform|loudness|energy|voice profile|speech ratio|amplitude)\b/ },
  { id: 'op.audio.spectrogram', label: 'Spectrogram (local FFT)', availability: 'local', match: /\b(spectrogram|fft|frequency)\b/ },
  { id: 'jellykit.audio.trim.v1', label: 'Trim / clip to a WAV', availability: 'local', match: /\b(trim|clip|cut|snippet)\b/ },
  { id: 'op.audio.transcribe', label: 'Speech-to-text (whisper-v3 via the hardened proxy)', availability: 'needs-key', unlock: 'Connect a Fireworks key in Model Access — STT runs on Fireworks', match: /\b(transcri\w*|speech.to.text|subtitle|caption)\b/ },
  { id: 'op.tts', label: 'Text-to-speech', availability: 'needs-key', unlock: 'Connect a Fireworks key in Model Access', match: /\b(text.to.speech|read aloud|tts|voiceover)\b/ },
];


const VIDEO_ENTRIES: FeasibilityEntry[] = [
  { id: 'eagle.media.video.inspect.v1', label: 'Frame contact sheet + metadata (local)', availability: 'local', match: /\b(frames|contact sheet|thumbnails|storyboard|video metadata)\b/ },
  { id: 'op.video.transcribe', label: 'Transcribe the audio track', availability: 'needs-key', unlock: 'Connect a Fireworks key in Model Access', match: /\b(subtitle|caption)\b/ },
];

const IMAGE_ENTRIES: FeasibilityEntry[] = [
  { id: 'op.image.preview', label: 'Preview + side-by-side compare (observable properties only)', availability: 'local', match: /\b(compare|side.by.side|dimensions)\b/ },
  { id: 'jellykit.image.compress.v1', label: 'Compress / resize', availability: 'local', match: /\b(compress|resize|optimize|shrink)\b/ },
  { id: 'op.image.ocr', label: 'OCR text in the image (local)', availability: 'local', match: /\b(ocr)\b/ },
  { id: 'op.image.describe', label: 'Vision description of the image', availability: 'needs-key', unlock: 'Connect a model key in Model Access', match: /\b(describe|caption this|what.*(image|photo|picture|screenshot))\b/ },
];

const ARCHIVE_ENTRIES: FeasibilityEntry[] = [
  { id: 'op.archive.unpack', label: 'Unpack ZIP/GZ (capped ≤50 MB, ≤200 entries, depth ≤2) and re-route contents', availability: 'local', match: /\b(zip|unzip|archive|unpack)\b/ },
];

const MODEL_ENTRIES: FeasibilityEntry[] = [
  { id: 'op.compose', label: 'Model-planned workspace composition + copilot tool loop', availability: 'needs-key', unlock: 'Connect any provider key in Model Access (a z.ai key runs the copilot; a Fireworks key also unlocks STT/TTS/vision)', match: /\b(plan|compose|build me|copilot|agent|multi.?step)\b/ },
];

const JELLYKIT_ENTRY: FeasibilityEntry = {
  id: 'jellykit.ui-only', label: '845 interactive JellyKit tools (business docs, images, calculators…)', availability: 'ui-only',
  unlock: 'They run inside their interactive studio on request — not executable from a plan DAG',
};

function entriesForKind(kind: FileKind): FeasibilityEntry[] {
  if (isTableKind(kind)) return TABLE_ENTRIES;
  if (isDocumentKind(kind)) return DOC_ENTRIES;
  if (kind === 'audio') return AUDIO_ENTRIES;
  if (kind === 'video') return VIDEO_ENTRIES;
  if (kind === 'image') return IMAGE_ENTRIES;
  if (kind === 'zip' || kind === 'gz') return ARCHIVE_ENTRIES;
  return [];
}

/** Full honest matrix for one file kind, resolved against THIS deployment. */
export function capabilitiesForKind(kind: FileKind, ctx: FeasibilityContext): FeasibilityEntry[] {
  const base = entriesForKind(kind).map((e) => (e.availability === 'needs-key' && ctx.hasModelKey ? { ...e, availability: 'local' as const } : e));
  return [...base, MODEL_ENTRIES[0], JELLYKIT_ENTRY];
}

const GROUP_ORDER: Availability[] = ['local', 'needs-key', 'gateway', 'ui-only'];
const GROUP_LABEL: Record<Availability, string> = {
  local: 'EXECUTABLE NOW (local, offline-capable)',
  'needs-key': 'POSSIBLE — NEEDS A KEY (user can enable)',
  gateway: 'GATEWAY-GATED (deployment env)',
  'ui-only': 'UI-ONLY (interactive studio, not plan-executable)',
};

/** Compact block for the compose packet — the model's ONLY source of availability truth. */
export function renderFeasibilityBlock(kinds: FileKind[], ctx: FeasibilityContext): string {
  const resolved = new Map<string, FeasibilityEntry>();
  for (const kind of kinds) for (const e of capabilitiesForKind(kind, ctx)) resolved.set(e.id, e);
  const lines: string[] = [];
  for (const av of GROUP_ORDER) {
    const group = [...resolved.values()].filter((e) => e.availability === av);
    if (!group.length) continue;
    lines.push(`${GROUP_LABEL[av]}:`);
    for (const e of group) lines.push(`  - ${e.id} — ${e.label}${e.unlock ? ` [unlock: ${e.unlock}]` : ''}`);
  }
  return lines.join('\n') || 'no ingestible file yet';
}

export interface FeasibilityVerdict {
  /** now = executable here · needs = possible with a key · gateway = deployment env · ui-only · unknown = outside the matrix */
  verdict: 'now' | 'needs' | 'gateway' | 'ui-only' | 'unknown';
  detail: string;
  alternatives: string[];
}

/** Deterministic possibility check — the copilot's `check_feasibility` oracle. No tokens, no execution. */
export function checkFeasibility(ask: string, ctx: FeasibilityContext): FeasibilityVerdict {
  const q = ask.toLowerCase();
  const pool = [...TABLE_ENTRIES, ...DOC_ENTRIES, ...AUDIO_ENTRIES, ...VIDEO_ENTRIES, ...IMAGE_ENTRIES, ...ARCHIVE_ENTRIES, ...MODEL_ENTRIES];
  const hit = pool.find((e) => e.match?.test(q));
  if (!hit) {
    return {
      verdict: 'unknown',
      detail: 'Not in the capability matrix. The compose path adapts honestly: it builds the most useful workspace the data DOES support and says what it adapted — or plan.deferred names the gap.',
      alternatives: ['compose_workspace with the objective', 'check get_workspace_state first'],
    };
  }
  const unlocked = hit.availability === 'needs-key' && ctx.hasModelKey;
  const alternatives = pool.filter((e) => e !== hit && e.availability === 'local').slice(0, 3).map((e) => e.label);
  if (hit.availability === 'local' || unlocked) {
    return { verdict: 'now', detail: `${hit.label} — executable right now (${hit.id}).`, alternatives };
  }
  if (hit.availability === 'needs-key') {
    return { verdict: 'needs', detail: `${hit.label} — possible, but ${hit.unlock ?? 'a key is required'}. Until then I will NOT pretend to run it.`, alternatives };
  }
  if (hit.availability === 'gateway') {
    return { verdict: 'gateway', detail: `${hit.label} — ${hit.unlock ?? 'requires the deployment gateway env'}.`, alternatives };
  }
  return { verdict: 'ui-only', detail: `${hit.label} — ${hit.unlock ?? 'interactive only'}.`, alternatives };
}
