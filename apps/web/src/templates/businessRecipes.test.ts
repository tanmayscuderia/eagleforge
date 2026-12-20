/**
 * Business recipes — the drift guard (Final Pack V2, 60 descriptors over the
 * five native studios). The descriptors are declarative: these tests pin the
 * vocabulary they rely on to the REAL contracts + registry, so a renamed
 * capability, component type or base studio fails here instead of silently
 * dropping recipes at runtime.
 */
import { describe, it, expect } from 'vitest';
import { CapabilityRegistry } from '@eagle/capability-registry';
import { WORKSPACE_COMPONENT_TYPES } from '@eagle/contracts';
import {
  BUSINESS_RECIPES, RECIPE_COUNT, RECIPE_FAMILIES, recipeById, rankBusinessRecipes, readinessFor,
  missingColumns, parseRequirements, recipeHint, recipeObjective, isTabularRecipe, type CapabilityTier,
} from './businessRecipes';
import { BUSINESS_RECIPES_DATA } from './businessRecipes.data';
import { TEMPLATES, type TemplateId } from './registry';
import { codeRunCap } from '../lib/codeCapability';
import { makeTranscribeCap, makeSpectrogramCap } from '../lib/sttCapability';
import { makeLocalTranscribeCap } from '../lib/localTranscribe';
import { agentAudioCaps } from '../lib/mediaCapabilities';
import { agentDocumentCaps } from '../lib/documentCapabilities';
import { joinCap } from '../lib/joinCapability';
import { sqlCapability, tableCreateCap } from '../lib/sqlCapability';
import type { FileKind } from '../lib/detect';

const FILE_KINDS: readonly FileKind[] = ['csv', 'tsv', 'xlsx', 'xls', 'ods', 'parquet', 'json', 'ndjson', 'yaml', 'toml', 'xml', 'pdf', 'docx', 'pptx', 'odt', 'epub', 'rtf', 'html', 'markdown', 'text', 'eml', 'ics', 'vcf', 'ipynb', 'msg', 'zip', 'gz', 'audio', 'video', 'image', 'unsupported'];

/** The registry as the app composes it for the agent (node-safe subset — the JellyKit JIT vocabulary registers at runtime). */
function buildRegistry(): CapabilityRegistry {
  const registry = new CapabilityRegistry();
  registry.registerBuiltins();
  const resolveNone = () => null;
  for (const cap of agentAudioCaps(resolveNone)) registry.register(cap);
  for (const cap of agentDocumentCaps(resolveNone)) registry.register(cap);
  registry.register(makeTranscribeCap(resolveNone));
  registry.register(makeLocalTranscribeCap(resolveNone));
  registry.register(makeSpectrogramCap(resolveNone));
  registry.register(codeRunCap);
  registry.register(joinCap);
  registry.register(sqlCapability);
  registry.register(tableCreateCap);
  return registry;
}

type RecipeCtx = Parameters<typeof readinessFor>[1];
const LOCAL: RecipeCtx = { hasTable: false, columns: [], kinds: [], capabilityTier: () => 'local' };

describe('RECIPE-UNIT: 60 business recipes over the five native studios', () => {
  it('RECIPE-UNIT-01: exactly 60 descriptors survive the enforced vocabulary check — 12 families × 5, real bases, real component types, real kinds', () => {
    expect(BUSINESS_RECIPES_DATA.length).toBe(60);
    expect(RECIPE_COUNT).toBe(60); // nothing was dropped at load
    expect(new Set(BUSINESS_RECIPES.map((r) => r.id)).size).toBe(60);
    expect(RECIPE_FAMILIES.length).toBe(12);
    for (const family of RECIPE_FAMILIES) expect(BUSINESS_RECIPES.filter((r) => r.family === family).length, family).toBe(5);
    for (const r of BUSINESS_RECIPES) {
      expect(Object.keys(TEMPLATES), `${r.id} base`).toContain(r.baseTemplateId);
      for (const k of r.kinds) expect(FILE_KINDS, `${r.id} kind ${k}`).toContain(k);
      for (const p of r.panels) expect(WORKSPACE_COMPONENT_TYPES, `${r.id} panel ${p.key}`).toContain(p.type);
      expect(r.triggers.length, `${r.id} triggers`).toBeGreaterThanOrEqual(3);
      expect(r.steps.length, `${r.id} steps`).toBeGreaterThanOrEqual(3);
      expect(r.followUps.length, `${r.id} followUps`).toBeGreaterThanOrEqual(2);
      expect(r.id).toMatch(/^[a-z-]+\.[a-z-]+$/); // family.slug — stable, sortable
    }
    for (const id of Object.keys(TEMPLATES) as TemplateId[]) expect(BUSINESS_RECIPES.some((x) => x.baseTemplateId === id), `no recipe for ${id}`).toBe(true);
  });

  it('RECIPE-UNIT-02: every declared capability id resolves in the real registry (or the documented JellyKit vocabulary) — a rename fails here', () => {
    const registry = buildRegistry();
    const missing = [...new Set(BUSINESS_RECIPES.flatMap((r) => r.capabilities))].filter((id) => !registry.get(id));
    expect(missing).toEqual([]);
  });

  it('RECIPE-UNIT-03: ranking — trigger phrases rank a confident recipe; explicit choice always wins; ambiguity yields candidates only', () => {
    const ranked = rankBusinessRecipes(BUSINESS_RECIPES, { objective: 'reconcile invoices and match payments for unpaid invoices', kinds: ['csv'] });
    expect(ranked.selected?.recipe.id).toBe('finance.invoice-reconciliation');
    expect(ranked.candidates[0].recipe.id).toBe('finance.invoice-reconciliation');
    const kpi = rankBusinessRecipes(BUSINESS_RECIPES, { objective: 'build a kpi explorer with actual vs target', kinds: ['xlsx'] });
    expect(kpi.selected?.recipe.family).toBe('Executive');
    const vague = rankBusinessRecipes(BUSINESS_RECIPES, { objective: 'make it better', kinds: ['csv'] });
    expect(vague.selected).toBeNull();
    expect(vague.candidates).toEqual([]);
    const explicit = rankBusinessRecipes(BUSINESS_RECIPES, { objective: 'anything', kinds: ['pdf'], explicitRecipeId: 'data.dataset-explorer' });
    expect(explicit.selected?.recipe.id).toBe('data.dataset-explorer');
    expect(explicit.selected?.explicit).toBe(true);
    expect(explicit.needsInputs).toBe(true); // a pdf cannot feed a table recipe — said, not hidden
    // the kindless recipe is compatible with anything (it reads the kernel's own events)
    expect(rankBusinessRecipes(BUSINESS_RECIPES, { objective: 'agent monitor', kinds: ['audio'] }).selected?.recipe.id).toBe('projects.agent-monitor');
  });

  it('RECIPE-UNIT-04: readiness is DERIVED — needs-input without a table, guided with missing columns, now only when base + inputs are all here, preview when a capability is absent', () => {
    const invoice = recipeById('finance.invoice-reconciliation')!;
    expect(isTabularRecipe(invoice)).toBe(true);
    const noTable = readinessFor(invoice, { ...LOCAL, kinds: [] });
    expect(noTable.level).toBe('needs-input');
    expect(noTable.label).toBe('Needs a table');
    const pricingCols = ['list_price_inr', 'unit_cost_inr', 'monthly_units', 'category', 'sku'];
    const guided = readinessFor(invoice, { ...LOCAL, hasTable: true, columns: pricingCols, kinds: ['csv'] });
    expect(guided.level).toBe('guided');
    expect(guided.missingColumns.length).toBeGreaterThan(0);
    expect(guided.detail[0]).toContain('Columns not found');
    const explorer = recipeById('data.dataset-explorer')!;
    const ready = readinessFor(explorer, { ...LOCAL, hasTable: true, columns: pricingCols, kinds: ['csv'] });
    expect(ready.level).toBe('now'); // declared base + table present + every capability local
    expect(ready.detail[0]).toContain('Data Intelligence');
    const absent = readinessFor(explorer, { hasTable: true, columns: pricingCols, kinds: ['csv'], capabilityTier: (id) => (id === 'eagle.data.sql.v1' ? 'absent' : 'local') });
    expect(absent.level).toBe('preview');
    expect(absent.detail.join(' ')).toContain('eagle.data.sql.v1 is not registered on this build');
    const screen = recipeById('general.screen-copilot')!;
    expect(readinessFor(screen, { ...LOCAL, kinds: ['image'] }).level).toBe('preview'); // declared preview — honest
    const pdf = recipeById('documents.pdf-analysis')!;
    expect(readinessFor(pdf, { ...LOCAL, kinds: ['csv'] }).level).toBe('needs-input');
    expect(readinessFor(pdf, { ...LOCAL, kinds: ['pdf'] }).level).toBe('now');
    const keyGated = readinessFor(explorer, { hasTable: true, columns: pricingCols, kinds: ['csv'], capabilityTier: (id): CapabilityTier => (id === 'eagle.data.sql.v1' ? 'needs-key' : 'local') });
    expect(keyGated.level).toBe('guided');
    expect(keyGated.detail.join(' ')).toContain('needs a connected key');
  });

  it('RECIPE-UNIT-05: column matching is fuzzy on separators and never invents a match; the hint keeps slots semantic', () => {
    const r = recipeById('finance.invoice-reconciliation')!;
    const reqs = parseRequirements(r);
    expect(missingColumns(r, [])).toEqual(reqs); // every requirement here is column-like
    // a requirement that names an input KIND is never a "missing column"
    expect(missingColumns(recipeById('data.dataset-explorer')!, [])).toEqual([]); // "table file, selected measure"
    // a column that IS the requirement under another separator style is found; an unrelated one is not
    const first = reqs[0];
    const renamed = first.toUpperCase().replace(/[^A-Z0-9]+/g, '_');
    expect(missingColumns(r, [renamed])).not.toContain(first);
    expect(missingColumns(r, ['totally_unrelated'])).toEqual(reqs);
    const hint = recipeHint(r);
    expect(hint).toContain('BUSINESS RECIPE: finance.invoice-reconciliation');
    expect(hint).toContain('semantic output slots');
    expect(hint).toContain(r.verification);
    expect(recipeObjective(r)).toBe(`${r.title} — ${r.tagline}`);
  });
});
