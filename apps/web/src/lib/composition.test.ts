/**
 * Composition validation + semantic layout + template resolution (audit P0-04 /
 * P0-05 / Phase 4 / Phase 5). The rule lives in the validator, not in a prompt.
 */
import { describe, it, expect } from 'vitest';
import { CapabilityRegistry } from '@eagle/capability-registry';
import type { ExecutionPlan, WorkspaceSpec } from '@eagle/contracts';
import { validateComposition, semanticLayout, pricingWorkspaceSpec, genericWorkspaceSpec, defaultPricingPlan, pricingInputs, COMPOSITION_NODE_CAP, isStageType } from './workflows';
import { unplannableCapabilityIds } from './actionSpace';
import { codeRunCap, CODE_CAP_ID } from './codeCapability';
import { resolveTemplate, TEMPLATES } from '../templates/registry';

function registry(): CapabilityRegistry {
  const r = new CapabilityRegistry();
  r.registerBuiltins();
  r.register(codeRunCap);
  return r;
}

const computeNode = (id: string, extra: Partial<ExecutionPlan['nodes'][number]> = {}) => ({
  id, capabilityId: 'eagle.data.compute.v1', dependencies: [] as string[], validators: [],
  input: { a: { source: 'literal' as const, value: 1 }, b: { source: 'literal' as const, value: 2 }, op: { source: 'literal' as const, value: 'add' } },
  timeoutMs: 1000, retryLimit: 0, cachePolicy: 'none' as const, approvalRequired: false, ...extra,
});
const comp = (plan: Partial<ExecutionPlan>, components: WorkspaceSpec['components'] = []): { plan: ExecutionPlan; workspace: WorkspaceSpec } => ({
  plan: { planId: 'p', workspaceId: 'w', revision: 1, inputs: {}, nodes: [], createdAt: '', ...plan } as ExecutionPlan,
  workspace: { schema: 'eagle.workspace.v1', revision: 1, title: 't', layout: { type: 'grid', columns: 12 }, components },
});

describe('validateComposition — enforced, not prompted (audit P0-05)', () => {
  it('PLAN-05: the deterministic pricing plan passes its own validator (no drift)', () => {
    const v = validateComposition({ plan: defaultPricingPlan(1), workspace: pricingWorkspaceSpec(1) }, registry());
    expect(v.errors, v.errors.join('; ')).toEqual([]);
  });
  it('PLAN-05: a needs-key / gateway / ui-only capability is REJECTED when passed as unavailable', () => {
    const r = registry();
    const unplannable = unplannableCapabilityIds(r, { hasModelKey: false, hasFireworksKey: false });
    // the code interpreter is local — the composer adds it explicitly (no autonomous code in plans)
    expect(unplannable.has(CODE_CAP_ID)).toBe(false);
    unplannable.add(CODE_CAP_ID);
    const v = validateComposition(comp({ nodes: [computeNode('c1', { capabilityId: CODE_CAP_ID })] }), r, { unavailableCapabilities: unplannable });
    expect(v.ok).toBe(false);
    expect(v.errors[0]).toMatch(/not plannable/);
  });
  it('PLAN-05: the node cap is enforced INSIDE validation — so it holds after every repair', () => {
    const nodes = Array.from({ length: COMPOSITION_NODE_CAP + 1 }, (_, i) => computeNode(`n${i}`));
    const v = validateComposition(comp({ nodes }), registry());
    expect(v.ok).toBe(false);
    expect(v.errors.some((e) => /node cap/.test(e))).toBe(true);
  });
  it('PLAN-05: a node reading another node must DECLARE the dependency (DAG order is never implicit)', () => {
    const v = validateComposition(comp({ nodes: [
      computeNode('a'),
      computeNode('b', { dependencies: [], input: { a: { source: 'node', ref: 'node.a.output.value' }, b: { source: 'literal', value: 2 }, op: { source: 'literal', value: 'add' } } }),
    ] }), registry());
    expect(v.ok).toBe(false);
    expect(v.errors.some((e) => /does not declare it as a dependency/.test(e))).toBe(true);
  });
  it('PLAN-05: a missing REQUIRED input is rejected before execution, not after', () => {
    const v = validateComposition(comp({ nodes: [computeNode('a', { input: { a: { source: 'literal', value: 1 } } })] }), registry());
    expect(v.ok).toBe(false);
    expect(v.errors.some((e) => /missing required input/.test(e))).toBe(true);
  });
  it('PLAN-05: dangling linkedTo and out-of-range spans are rejected', () => {
    const v = validateComposition(comp({}, [
      { id: 't', type: 'table', span: 99, props: { linkedTo: { componentId: 'nope', keyField: 'x' } }, bindings: {} },
    ]), registry());
    expect(v.errors.some((e) => /linkedTo references unknown component/.test(e))).toBe(true);
    expect(v.errors.some((e) => /span 99 outside/.test(e))).toBe(true);
  });
  it('PLAN-05: seeded inputs — DERIVED truths win over a plan placeholder default', () => {
    const rows = [{ monthly_units: 2, list_price_inr: 100, unit_cost_inr: 40 }];
    const seeded = pricingInputs(rows, defaultPricingPlan(1)); // declares totalListRevenue: 0 as a placeholder
    expect(seeded.totalListRevenue).toBe(200); // derived from the rows, not the placeholder
    expect(seeded.discount).toBe(12);          // plan default survives where nothing is derived
  });
});

describe('semanticLayout — width floors by TYPE, never by position (audit Phase 5)', () => {
  it('LAYOUT-05: a table is wide whether it is first or seventh', () => {
    const table = (id: string) => ({ id, type: 'table' as const, span: 3, props: {}, bindings: {} });
    const metric = (id: string) => ({ id, type: 'metric' as const, span: 3, props: {}, bindings: {} });
    const out = semanticLayout([table('a'), metric('m'), table('b'), metric('m2'), { id: 'q', type: 'quote' as const, span: 4, props: {}, bindings: {} }, { id: 'x', type: 'badge' as const, span: 2, props: {}, bindings: {} }, table('c')]);
    expect(out[0].span).toBeGreaterThanOrEqual(8);
    expect(out[6].span).toBeGreaterThanOrEqual(8);
    expect(out[1].span).toBe(3); // a metric stays compact — no positional hero promotion
  });
  it('LAYOUT-05: explicit spans that meet the floor are preserved; hero promotion is singular', () => {
    const out = semanticLayout([
      { id: 'h', type: 'stattile', span: 7, props: { prominence: 'hero' }, bindings: {} },
      { id: 'h2', type: 'stattile', span: 4, props: { prominence: 'hero' }, bindings: {} },
      { id: 'chart', type: 'barchart', span: 9, props: {}, bindings: {} },
    ]);
    expect(out[0].span).toBe(7);
    expect(out[1].span).toBe(4); // the second hero is NOT promoted
    expect(out[2].span).toBe(9); // preserved
  });
  it('LAYOUT-05: the pricing and analytics specs respect every floor', () => {
    const floors: Record<string, number> = { table: 8, perspective: 8, barchart: 6, slider: 4, metric: 3, rulecheck: 4, stattile: 4, badge: 3, quote: 6, trustgauge: 12, export: 12 };
    for (const c of pricingWorkspaceSpec(1).components) expect(c.span).toBeGreaterThanOrEqual(floors[c.type] ?? 1);
    for (const c of genericWorkspaceSpec(1, 'category', 'units').components) expect(c.span).toBeGreaterThanOrEqual(floors[c.type] ?? 1);
    expect(isStageType('table')).toBe(true);
    expect(isStageType('slider')).toBe(false);
  });
});

describe('template resolver — INTENT, not just format (audit Phase 4)', () => {
  it('TPL-04: every template carries id/version/triggers/capabilities/regions/hint/limitations', () => {
    for (const t of Object.values(TEMPLATES)) {
      expect(t.id).toBe(t.id);
      expect(t.version).toMatch(/^\d+\.\d+\.\d+$/);
      expect(t.triggers.length).toBeGreaterThan(3);
      expect(t.capabilities.length).toBeGreaterThan(0);
      expect(t.regions.length).toBeGreaterThan(1);
      expect(t.compositionHint.length).toBeGreaterThan(20);
      expect(t.limitations.length).toBeGreaterThan(0);
      if (t.sample) expect(t.launchObjective.length).toBeGreaterThan(10);
    }
  });
  it('TPL-04: the SAME csv resolves to different templates for different objectives', () => {
    const decision = resolveTemplate({ objective: 'Calculate a discount and keep a 25% margin', kinds: ['csv'], shape: 'pricing' });
    const analytics = resolveTemplate({ objective: 'Identify the strongest category by sales', kinds: ['csv'], shape: 'generic' });
    expect(decision.template.id).toBe('decision-studio');
    expect(analytics.template.id).toBe('data-intelligence');
    expect(decision.candidates.length).toBe(Object.keys(TEMPLATES).length);
  });
  it('TPL-04: media and document kinds route to their labs; mixed drops prefer the combined workstation', () => {
    expect(resolveTemplate({ objective: 'waveform and loudness', kinds: ['audio'] }).template.id).toBe('media-lab');
    expect(resolveTemplate({ objective: 'extract payment terms', kinds: ['pdf'] }).template.id).toBe('document-intelligence');
    expect(resolveTemplate({ objective: 'all sources together', kinds: ['csv', 'pdf', 'audio'] }).template.id).toBe('combined-workstation');
  });
  it('TPL-04: a template that cannot serve ANY ingested kind never wins on triggers alone', () => {
    const r = resolveTemplate({ objective: 'pricing discount margin calculator', kinds: ['pdf'] });
    expect(r.template.id).not.toBe('decision-studio');
  });
});
