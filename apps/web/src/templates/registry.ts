/**
 * EagleForge — Template registry (audit Phase 4).
 *
 * Templates are THIN declarative manifests over the studio builders that
 * already exist: id + version, intent triggers, input requirements, the
 * capabilities the builder actually uses, component regions, a composition
 * hint for Stage B, a one-click launch, and honest limitations. NO execution
 * logic lives here — a template resolves to a builder; the kernel runs it.
 *
 * Selection considers INTENT, not just the file format: the same CSV becomes a
 * Decision Studio for "calculate a discount", a Data Intelligence workspace for
 * "strongest category", or stays an Automation target for "convert". The
 * resolver ranks candidates and exposes the full ranked list so the composer
 * can name its second choice honestly.
 */
import type { FileKind } from '../lib/detect';
import { isTableKind, isDocumentKind } from '../lib/detect';

export type TemplateId =
  | 'decision-studio'
  | 'data-intelligence'
  | 'media-lab'
  | 'document-intelligence'
  | 'combined-workstation';

export type TemplateRegionId = 'main' | 'left' | 'right' | 'bottom';

export interface TemplateRegion {
  region: TemplateRegionId;
  purpose: string;
  /** Component types that belong here (semantic placement — see lib/workflows). */
  types: string[];
}

export interface WorkspaceTemplate {
  id: TemplateId;
  version: string;
  title: string;
  tagline: string;
  /** Intent triggers — word-boundary, case-insensitive matches against the objective. */
  triggers: string[];
  /** File kinds this template serves. */
  kinds: FileKind[];
  /** Capabilities the existing builder actually uses — feeds the bounded Stage B inventory. */
  capabilities: string[];
  regions: TemplateRegion[];
  /** One line for the composer: what a good composition looks like here. */
  compositionHint: string;
  /** Sample the Home launcher loads (tabular templates only). */
  sample?: 'pricing' | 'generic';
  /** The objective the Home launcher builds with. */
  launchObjective: string;
  /** Honest about what this template does NOT do. */
  limitations: string[];
}

const TABLE_KINDS: FileKind[] = ['csv', 'tsv', 'xlsx', 'xls', 'ods', 'json', 'ndjson', 'yaml', 'toml', 'xml', 'parquet'];
const DOC_KINDS: FileKind[] = ['pdf', 'docx', 'pptx', 'odt', 'epub', 'rtf', 'html', 'markdown', 'text', 'eml', 'ics', 'vcf', 'ipynb', 'msg'];
const MEDIA_KINDS: FileKind[] = ['audio', 'video', 'image'];

export const TEMPLATES: Record<TemplateId, WorkspaceTemplate> = {
  'decision-studio': {
    id: 'decision-studio',
    version: '1.0.0',
    title: 'Decision Studio',
    tagline: 'A what-if calculator with a business rule — knobs in, verified margin out.',
    triggers: ['pricing', 'price', 'discount', 'margin', 'profit', 'quote', 'what-if', 'calculator', 'scenario', 'cost'],
    kinds: TABLE_KINDS,
    capabilities: ['eagle.data.compute.v1', 'eagle.data.aggregate.v1', 'eagle.data.sql.v1', 'eagle.data.join.v1'],
    regions: [
      { region: 'main', purpose: 'hero outcome + breakdown chart', types: ['stattile', 'metric', 'barchart', 'pie', 'line', 'table'] },
      { region: 'right', purpose: 'controls and the rule check', types: ['slider', 'select', 'rulecheck', 'progress'] },
      { region: 'bottom', purpose: 'read + export', types: ['quote', 'text', 'export', 'trustgauge'] },
    ],
    compositionHint: 'Lead with ONE hero outcome (discounted revenue or margin), dock the sliders and the pass/fail rule on the right, pair a breakdown chart with a table in the main stage, finish with a takeaway quote and the export.',
    sample: 'pricing',
    launchObjective: 'Build an enterprise pricing calculator with a minimum margin of 25%',
    limitations: ['Model recomposition needs a key (BYOK or the deployment key) — the deterministic studio works keyless.'],
  },
  'data-intelligence': {
    id: 'data-intelligence',
    version: '1.0.0',
    title: 'Data Intelligence',
    tagline: 'Any table → grouped breakdown, chart, pivot and SQL — in seconds, locally.',
    triggers: ['analyze', 'analyse', 'sales', 'region', 'category', 'strongest', 'top', 'ranking', 'breakdown', 'trend', 'dashboard', 'share', 'by '],
    kinds: TABLE_KINDS,
    capabilities: ['eagle.data.sql.v1', 'eagle.data.aggregate.v1', 'eagle.data.import_table.v1', 'eagle.data.join.v1', 'eagle.data.import.v1'],
    regions: [
      { region: 'main', purpose: 'pivot + chart + table over the same aggregate', types: ['perspective', 'barchart', 'line', 'pie', 'heatmap', 'table', 'stattile'] },
      { region: 'right', purpose: 'grouped-by / aggregated badges', types: ['badge', 'metric'] },
      { region: 'bottom', purpose: 'read + export', types: ['quote', 'export', 'trustgauge'] },
    ],
    compositionHint: 'One hero stat (rows or total), a pivot and a chart over the SAME grouped aggregate (linked via linkedTo), a table beside them, a takeaway quote, then export.',
    sample: 'generic',
    launchObjective: 'Analyze sales by region — totals, chart and ranking',
    limitations: ['Joins need a second dataset (drag one in, then ⚭ join).'],
  },
  'media-lab': {
    id: 'media-lab',
    version: '1.0.0',
    title: 'Media Lab',
    tagline: 'Audio, video and images analyzed with local DSP — waveform, loudness, frames.',
    triggers: ['audio', 'video', 'waveform', 'loudness', 'spectrogram', 'frames', 'image', 'compress', 'clip', 'trim', 'transcribe'],
    kinds: MEDIA_KINDS,
    capabilities: ['jellykit.audio.analyze.v1', 'eagle.media.video.inspect.v1', 'jellykit.image.compress.v1', 'eagle.audio.transcribe.local.v1'],
    regions: [
      { region: 'main', purpose: 'waveform / contact sheet / preview', types: ['waveform', 'spectrogram', 'videoinspector', 'image', 'audio', 'medialist'] },
      { region: 'left', purpose: 'media properties', types: ['badge', 'metric'] },
      { region: 'bottom', purpose: 'export', types: ['export'] },
    ],
    compositionHint: 'The waveform or frame sheet owns the main stage at full width; media properties (duration, channels, resolution) sit as badges; export last.',
    launchObjective: 'Show me this media — waveform, properties and loudness',
    limitations: ['Speech-to-text needs a Fireworks key; everything else runs locally.'],
  },
  'document-intelligence': {
    id: 'document-intelligence',
    version: '1.0.0',
    title: 'Document Intelligence',
    tagline: 'PDF/DOCX extracted locally, SQL-searchable, with an optional model read.',
    triggers: ['pdf', 'document', 'contract', 'invoice', 'extract', 'parties', 'terms', 'payment', 'review', 'read'],
    kinds: DOC_KINDS,
    // every id is a REAL manifest — `eagle.documents.ocr.v1` (plural) is the registered gateway capability
    capabilities: ['eagle.document.extract.v1', 'eagle.documents.understand.v1', 'eagle.documents.ocr.v1', 'eagle.search.query.v1'],
    regions: [
      { region: 'main', purpose: 'extracted pages / OCR evidence', types: ['table', 'evidence', 'image', 'text'] },
      { region: 'left', purpose: 'document facts', types: ['metric', 'badge'] },
      { region: 'bottom', purpose: 'AI read + export', types: ['quote', 'list', 'export', 'trustgauge'] },
    ],
    compositionHint: 'Page metrics as compact tiles, the extracted text as a wide table, the model read as a quote with a takeaways list, export last.',
    launchObjective: 'Extract and review this document — parties, term, payment and termination',
    limitations: ['The AI read sends a bounded excerpt to the connected model — extraction and SQL search stay local.'],
  },
  'combined-workstation': {
    id: 'combined-workstation',
    version: '1.0.0',
    title: 'Combined Workstation',
    tagline: 'Mixed drops → ONE linked workstation; every family contributes nodes.',
    triggers: ['combined', 'together', 'mixed', 'all sources', 'workstation'],
    kinds: [...TABLE_KINDS, ...DOC_KINDS, ...MEDIA_KINDS],
    capabilities: ['jellykit.audio.analyze.v1', 'eagle.media.video.inspect.v1', 'jellykit.image.compress.v1', 'eagle.document.extract.v1', 'eagle.data.import_table.v1'],
    regions: [
      { region: 'main', purpose: 'media + document surfaces', types: ['waveform', 'videoinspector', 'image', 'table'] },
      { region: 'left', purpose: 'per-source badges', types: ['badge', 'metric'] },
      { region: 'bottom', purpose: 'export', types: ['export'] },
    ],
    compositionHint: 'One wide surface per source family, badges for per-source facts, a single export.',
    launchObjective: 'Combine these sources into one workstation',
    limitations: ['CSV SQL lives in its Analytics studio — the combined view says so instead of faking it.'],
  },
};

export const templateById = (id: string): WorkspaceTemplate | null => (TEMPLATES as Record<string, WorkspaceTemplate>)[id] ?? null;

const kindScore = (t: WorkspaceTemplate, kinds: FileKind[]): number => {
  const present = kinds.filter((k) => k !== 'unsupported');
  if (!present.length) return 0;
  const hit = present.filter((k) => t.kinds.includes(k)).length;
  if (!hit) return -4; // a template that cannot serve ANY ingested kind ranks last
  return hit * 2;
};

/**
 * Rank templates by INTENT + ingested kinds + data shape. Deterministic, no
 * model call — the composer gets the winner and the ranking for free.
 */
export function resolveTemplate(input: { objective: string; kinds: FileKind[]; shape?: 'pricing' | 'generic' }): {
  template: WorkspaceTemplate;
  score: number;
  candidates: Array<{ id: TemplateId; score: number }>;
} {
  const o = (input.objective ?? '').toLowerCase();
  const kinds = input.kinds ?? [];
  const families = new Set(kinds.map((k) => (isTableKind(k) ? 'table' : isDocumentKind(k) ? 'doc' : MEDIA_KINDS.includes(k) ? 'media' : 'other')));
  const candidates = (Object.values(TEMPLATES) as WorkspaceTemplate[]).map((t) => {
    const hit = kinds.filter((k) => k !== 'unsupported' && t.kinds.includes(k)).length;
    const servable = kinds.every((k) => k === 'unsupported') || hit > 0; // cannot serve ANY ingested kind → never wins
    let score = kindScore(t, kinds);
    for (const trig of t.triggers) {
      const word = trig.trim();
      const escaped = word.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      if (new RegExp(`\\b${escaped}\\b`, 'i').test(o)) score += 2;
    }
    if (input.shape === 'pricing' && t.id === 'decision-studio') score += 4;
    if (input.shape === 'generic' && t.id === 'data-intelligence') score += 2;
    if (families.size >= 2 && t.id === 'combined-workstation') score += 3 + families.size;
    return { id: t.id, score, servable };
  }).sort((a, b) => b.score - a.score);
  const top = candidates.find((c) => c.servable && c.score > 0) ?? null;
  const template = top ? TEMPLATES[top.id] : TEMPLATES['data-intelligence'];
  return { template, score: top?.score ?? 0, candidates: candidates.map(({ id, score }) => ({ id, score })) };
}

/** Synthetic sample for the Data Intelligence launcher — sales by region/rep. */
export const SALES_SAMPLE_NAME = 'sales-by-region.csv';
export const SALES_SAMPLE_CSV = `region,rep,units,unit_price,unit_cost
North,Asha,120,199,142
North,Rohan,88,199,142
North,Meera,64,199,142
South,Divya,150,189,138
South,Karthik,96,189,138
West,Ishaan,72,209,150
West,Neha,132,209,150
East,Arjun,58,179,131
East,Priya,84,179,131
Central,Vikram,66,219,160
Central,Ananya,44,219,160
North,Asha,140,199,142
South,Divya,120,189,138
West,Neha,110,209,150
East,Priya,76,179,131
Central,Vikram,52,219,160
North,Rohan,92,199,142
South,Karthik,104,189,138
West,Ishaan,80,209,150
East,Arjun,66,179,131
`;
