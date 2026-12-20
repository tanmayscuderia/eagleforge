/**
 * Business recipes — 60 declarative launchers over the FIVE native studio
 * builders (template registry, audit Phase 4 — extended with the "Final Pack"
 * descriptors, schema `eagleforge.business-recipes.v2`).
 *
 * A recipe is a MANIFEST, never a plan: it names an intent (triggers), chooses
 * a base studio (`baseTemplateId`), lists semantic output slots (panels — NOT
 * node refs), the guided steps, the follow-up intents and what verification
 * means. The kernel runs the base builder; the model gets the recipe as a
 * bounded hint for Stage B; nothing here executes.
 *
 * Honesty rules (enforced here, not prompted):
 *   • a descriptor with an unknown base studio or component type is DROPPED at
 *     load (RECIPE-UNIT-01 pins the count);
 *   • readiness is DERIVED from the real inputs + the registry's capability
 *     tiers — `readiness: base` in the file only means "the base studio exists";
 *   • launching never loads a synthetic sample over a real dataset — that is
 *     the caller's explicit choice (`Try with sample data`).
 */
import { WORKSPACE_COMPONENT_TYPES, type WorkspaceComponentType } from '@eagle/contracts';
import { isDocumentKind, isTableKind, type FileKind } from '../lib/detect';
import { TEMPLATES, type TemplateId, type WorkspaceTemplate } from './registry';
import { BUSINESS_RECIPES_DATA } from './businessRecipes.data';

/** What the DESCRIPTOR declares — only "the base studio exists in source"; the real readiness is derived (`readinessFor`). */
export type RecipeDeclaredReadiness = 'base' | 'conditional' | 'preview';
export type RecipeMode = 'liquid' | 'workstation' | 'focus';

export interface RecipePanel {
  key: string;
  type: WorkspaceComponentType;
  span: number;
  props: Record<string, unknown>;
  /** Semantic output slot (e.g. `primary`, `rows`, `findings`) — NOT a node ref. */
  slot: string | null;
  bindingFields: string[];
  visibility: 'resolved-output' | 'committed-snapshot';
}

export interface BusinessRecipe extends Omit<WorkspaceTemplate, 'id' | 'sample'> {
  id: string;
  baseTemplateId: TemplateId;
  family: string;
  readiness: RecipeDeclaredReadiness;
  mode: RecipeMode;
  archetype: string;
  /** Comma-separated requirements — column names for tabular bases, inputs otherwise. */
  inputRequirements: string;
  panels: RecipePanel[];
  steps: string[];
  /** Intent strings (resolved to real tools/actions by the agent) — never tool ids. */
  followUps: string[];
  verification: string;
  permissions: string;
  memory: string[];
}

const COMPONENT_TYPES = new Set<string>(WORKSPACE_COMPONENT_TYPES);
const BASE_IDS = new Set<string>(Object.keys(TEMPLATES));

/** Enforced vocabulary: only descriptors over a real base studio + real component types survive. */
export const BUSINESS_RECIPES: BusinessRecipe[] = BUSINESS_RECIPES_DATA.filter(
  (r) => BASE_IDS.has(r.baseTemplateId) && r.panels.length > 0 && r.panels.every((p) => COMPONENT_TYPES.has(p.type)),
);
export const RECIPE_COUNT = BUSINESS_RECIPES.length;
export const RECIPE_FAMILIES: string[] = [...new Set(BUSINESS_RECIPES.map((r) => r.family))];
export const recipeById = (id: string): BusinessRecipe | null => BUSINESS_RECIPES.find((r) => r.id === id) ?? null;
export const isTabularRecipe = (r: BusinessRecipe): boolean => r.baseTemplateId === 'data-intelligence' || r.baseTemplateId === 'decision-studio';

const normalize = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();

export interface RecipeRank {
  /** A confident match (or the explicit choice). Null when the intent is ambiguous. */
  selected: { recipe: BusinessRecipe; score: number; explicit: boolean } | null;
  /** Ranked compatible candidates for the gallery / the composer. */
  candidates: Array<{ recipe: BusinessRecipe; score: number }>;
  needsInputs: boolean;
}

/**
 * Deterministic ranking over the descriptors: trigger phrases (whole-phrase,
 * longer phrase scores higher) + ingested-kind overlap. An explicit recipe id
 * always wins; a tie is not "confident" and yields candidates only.
 */
export function rankBusinessRecipes(recipes: BusinessRecipe[], input: { objective: string; kinds: FileKind[]; explicitRecipeId?: string }): RecipeRank {
  const q = ` ${normalize(input.objective)} `;
  const kinds = input.kinds.filter((k) => k !== 'unsupported');
  const scored = recipes.map((recipe) => {
    const explicit = recipe.id === input.explicitRecipeId;
    const hits = kinds.filter((k) => recipe.kinds.includes(k)).length;
    // `projects.agent-monitor` declares no kinds on purpose — it reads the kernel's own events
    const compatible = kinds.length === 0 || hits > 0 || recipe.id === 'projects.agent-monitor';
    const phraseScore = recipe.triggers.reduce((s, t) => {
      const norm = normalize(t);
      return s + (norm && q.includes(` ${norm} `) ? 4 + norm.split(' ').length : 0);
    }, 0);
    return { recipe, explicit, compatible, score: phraseScore + hits * 2, phraseScore };
  });
  const chosen = scored.find((x) => x.explicit);
  if (chosen) return { selected: { recipe: chosen.recipe, score: chosen.score, explicit: true }, candidates: [{ recipe: chosen.recipe, score: chosen.score }], needsInputs: !chosen.compatible || !kinds.length };
  const shortlist = scored
    // kind overlap alone is compatibility, not intent — a candidate needs a trigger hit
    .filter((x) => x.compatible && x.phraseScore > 0)
    .sort((a, b) => b.score - a.score || a.recipe.id.localeCompare(b.recipe.id))
    .slice(0, 4);
  const confident = shortlist[0] && (!shortlist[1] || shortlist[0].score > shortlist[1].score);
  return {
    selected: confident ? { recipe: shortlist[0].recipe, score: shortlist[0].score, explicit: false } : null,
    candidates: shortlist.map(({ recipe, score }) => ({ recipe, score })),
    needsInputs: !kinds.length,
  };
}

export function parseRequirements(recipe: BusinessRecipe): string[] {
  return recipe.inputRequirements.split(',').map((s) => s.trim()).filter(Boolean);
}

const squash = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, '');

/** Requirement phrases that name an INPUT KIND, not a column — never reported as a "missing column". */
const NON_COLUMN_REQUIREMENT = /\b(files?|documents?|inputs?|questions?|sources|screenshots?|notes|transcript|events|tree|artifacts|intent|formula|data|analysis|measures?|values|assumptions|baseline)\b/i;

/**
 * Requirements (column-like) not found in the table's columns — fuzzy on
 * separators, honest about the rest. A requirement that names an input kind
 * ("table file", "selected measure") is satisfied by the table itself.
 */
export function missingColumns(recipe: BusinessRecipe, columns: string[]): string[] {
  const cols = columns.map(squash);
  return parseRequirements(recipe).filter((req) => {
    if (NON_COLUMN_REQUIREMENT.test(req)) return false;
    const n = squash(req);
    return n.length > 2 && !cols.some((c) => c === n || (n.length >= 4 && c.length >= 4 && (c.includes(n) || n.includes(c))));
  });
}

export type CapabilityTier = 'local' | 'needs-key' | 'gateway' | 'ui-only' | 'absent';

export interface RecipeContext {
  /** A table is ingested in the current workspace. */
  hasTable: boolean;
  columns: string[];
  /** Kinds of the files currently in memory for this workspace. */
  kinds: FileKind[];
  /** Derived from the registry (`tierOf`) — `absent` when the id is not registered on this build. */
  capabilityTier: (id: string) => CapabilityTier;
}

export type ReadinessLevel = 'now' | 'guided' | 'needs-input' | 'preview';

export interface RecipeReadiness {
  level: ReadinessLevel;
  label: string;
  /** Honest lines for the launch sheet: what runs, what is guided, what is blocked. */
  detail: string[];
  missingColumns: string[];
}

function needsLabel(kinds: FileKind[]): string {
  const parts = [
    kinds.some(isTableKind) && 'a table',
    kinds.some(isDocumentKind) && 'a document',
    kinds.some((k) => k === 'audio' || k === 'video') && 'audio/video',
    kinds.includes('image') && 'an image',
  ].filter(Boolean) as string[];
  // a chip, not a sentence — two kind families read at a glance, more become "input"
  return parts.length === 0 ? 'input' : parts.length > 2 ? 'input' : parts.join(' or ');
}

/**
 * Readiness is DERIVED, never read off the descriptor: the registry decides
 * which capabilities exist, the workspace decides which inputs exist.
 *   now         — the base studio builds over what is already here
 *   guided      — the base studio opens with this objective; specialized steps are guided
 *   needs-input — the required input is not present (nothing is loaded over your data)
 *   preview     — a declared capability is absent / interactive-only here
 */
export function readinessFor(recipe: BusinessRecipe, ctx: RecipeContext): RecipeReadiness {
  const base: WorkspaceTemplate = TEMPLATES[recipe.baseTemplateId];
  const blocked = recipe.capabilities
    .map((id) => ({ id, tier: ctx.capabilityTier(id) }))
    .filter((c) => c.tier !== 'local');
  const blockedLines = blocked.map((b) => (
    b.tier === 'absent' ? `${b.id} is not registered on this build`
      : b.tier === 'gateway' ? `${b.id} needs the deployment gateway`
        : b.tier === 'ui-only' ? `${b.id} is an interactive-studio tool (not plan-executable)`
          : `${b.id} needs a connected key`
  ));
  if (recipe.readiness === 'preview' || blocked.some((b) => b.tier === 'absent' || b.tier === 'ui-only')) {
    return {
      level: 'preview',
      label: 'Preview only',
      detail: [`${base.title} opens with this objective; the specialized panels cannot run here:`, ...blockedLines],
      missingColumns: [],
    };
  }
  const tabular = isTabularRecipe(recipe);
  const kindOk = recipe.kinds.length === 0 || recipe.kinds.some((k) => ctx.kinds.includes(k));
  if (tabular && !ctx.hasTable) {
    return { level: 'needs-input', label: 'Needs a table', detail: ['Bring a CSV / Excel / JSON table — the same studio builds over it. Nothing is loaded over your data.'], missingColumns: [] };
  }
  if (!tabular && !kindOk) {
    const what = needsLabel(recipe.kinds);
    const detail = what === 'input'
      ? `Bring the sources this recipe lists (${recipe.inputRequirements}) — the ${base.title} builds over them.`
      : `Bring ${what} (${recipe.kinds.slice(0, 4).join(', ')}…) — the ${base.title} builds over it.`;
    return { level: 'needs-input', label: `Needs ${what}`, detail: [detail], missingColumns: [] };
  }
  const missing = tabular && ctx.hasTable ? missingColumns(recipe, ctx.columns) : [];
  if (missing.length) {
    return {
      level: 'guided',
      label: 'Guided — columns missing',
      detail: [`${base.title} opens with this objective over your table. Columns not found: ${missing.join(', ')} — the studio adapts to what the data supports and says so.`, ...blockedLines],
      missingColumns: missing,
    };
  }
  const steps = recipe.steps.slice(0, 4).map((s, i) => `${i + 1}. ${s}`);
  if (blocked.length || recipe.readiness !== 'base') {
    return { level: 'guided', label: 'Guided', detail: [`${base.title} opens with this objective — the specialized steps are guided:`, ...steps, ...blockedLines], missingColumns: [] };
  }
  const ready: RecipeReadiness = { level: 'now', label: 'Runs now', detail: [`${base.title} builds over what is here — deterministically, through the same kernel.`, ...steps], missingColumns: [] };
  return ready;
}

/** The objective a recipe launches its base studio with (readable in the prompt box). */
export const recipeObjective = (recipe: BusinessRecipe): string => `${recipe.title} — ${recipe.tagline}`;

/** Bounded hint for the composer / the copilot brief — slots are semantic, bindings must be real. */
export function recipeHint(recipe: BusinessRecipe): string {
  const slots = recipe.panels.map((p) => `${p.type}${p.slot ? `(${p.slot})` : ''}`).join(', ');
  return [
    `BUSINESS RECIPE: ${recipe.id} — ${recipe.title} (${recipe.family}) on ${recipe.baseTemplateId}.`,
    recipe.compositionHint,
    `Panels (semantic output slots — bind ONLY to real node outputs / inputs; never invent values): ${slots}.`,
    `Verify: ${recipe.verification}.`,
  ].join(' ');
}
