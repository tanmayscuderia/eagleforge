/**
 * Eagle Live — Workflow A orchestration: pricing workbook → live workspace.
 *
 * 1. Ingest CSV (deterministic capability)
 * 2. Ask the model (via /api, Fireworks open-weight) for a typed plan —
 *    with a deterministic fallback plan when model access is unavailable
 *    (clearly labeled in the UI — honest states).
 * 3. Execute the plan in-browser (local compute, content-addressed cache).
 * 4. Compose the workspace spec; sliders recompute locally with node
 *    invalidation — no model call on parameter changes.
 */
import type { ExecutionPlan, WorkspaceSpec } from '@eagle/contracts';
import { profileTable } from '@eagle/capability-registry';
import { routerConfig } from '../state/store';

export async function ingestCsv(name: string, text: string, registry: import('@eagle/capability-registry').CapabilityRegistry): Promise<{ rows: Array<Record<string, unknown>>; summary: string }> {
  const { output, validation } = await registry.invoke('eagle.data.import.v1', { text }, {
    workspaceId: 'w', sessionId: 's', runId: crypto.randomUUID(), nodeId: 'ingest',
  });
  const ok = validation.every((v) => v.valid);
  const { rows, profile } = output as { rows: Array<Record<string, unknown>>; profile: ReturnType<typeof profileTable> };
  const summary = `${name}: ${profile.rowCount} rows, ${profile.columns.length} columns (${profile.columns.map((c) => c.name).join(', ')})${ok ? '' : ' [validation warnings]'}`;
  return { rows, summary };
}

/** Deterministic fallback plan — the same shape the model would emit. */
export function defaultPricingPlan(revision: number): ExecutionPlan {
  return {
    planId: crypto.randomUUID(),
    workspaceId: 'pricing-studio',
    revision,
    inputs: {
      discount: { type: 'number', value: 12, min: 0, max: 30, label: 'Customer discount %' },
      marginTarget: { type: 'number', value: 25, min: 0, max: 60, label: 'Margin target %' },
    },
    nodes: [
      {
        id: 'listRevenueAfterDiscount', capabilityId: 'eagle.data.compute.v1', dependencies: [], validators: [],
        input: {
          a: { source: 'input', ref: 'totalListRevenue' },
          b: { source: 'input', ref: 'discount' },
          op: { source: 'literal', value: 'mul' },
        },
        timeoutMs: 2000, retryLimit: 1, cachePolicy: 'content-addressed', approvalRequired: false,
        params: {},
      },
      {
        id: 'discountPct', capabilityId: 'eagle.data.compute.v1', dependencies: [], validators: [],
        input: {
          a: { source: 'input', ref: 'totalCost' },
          b: { source: 'input', ref: 'totalListRevenue' },
          op: { source: 'literal', value: 'pct' },
        },
        timeoutMs: 2000, retryLimit: 1, cachePolicy: 'content-addressed', approvalRequired: false,
        params: {},
      },
      {
        id: 'byCategory', capabilityId: 'eagle.data.aggregate.v1', dependencies: [], validators: [],
        input: {
          rows: { source: 'input', ref: 'rows' },
          groupBy: { source: 'literal', value: 'category' },
          valueColumn: { source: 'literal', value: 'monthly_units' },
          op: { source: 'literal', value: 'sum' },
        },
        timeoutMs: 5000, retryLimit: 1, cachePolicy: 'content-addressed', approvalRequired: false,
        params: {},
      },
    ],
    createdAt: new Date().toISOString(),
  };
}

export function pricingDerived(rows: Array<Record<string, unknown>>): Record<string, unknown> {
  let totalListRevenue = 0;
  let totalCost = 0;
  let totalUnits = 0;
  for (const r of rows) {
    const units = Number(r['monthly_units']) || 0;
    totalListRevenue += (Number(r['list_price_inr']) || 0) * units;
    totalCost += (Number(r['unit_cost_inr']) || 0) * units;
    totalUnits += units;
  }
  const blendedMargin = totalListRevenue > 0 ? ((totalListRevenue - totalCost) / totalListRevenue) * 100 : 0;
  return {
    rows,
    totalListRevenue: Math.round(totalListRevenue),
    totalCost: Math.round(totalCost),
    totalUnits,
    blendedMargin: Math.round(blendedMargin * 100) / 100,
    discountPct: Math.round(blendedMargin * 100) / 100,
    listRevenueAfterDiscount: 0, // filled by the DAG
  };
}

export function pricingWorkspaceSpec(): WorkspaceSpec {
  return {
    schema: 'eagle.workspace.v1',
    revision: 1,
    title: 'Enterprise Pricing Studio',
    layout: { type: 'grid', columns: 12 },
    components: [
      { id: 'discount', type: 'slider', span: 4, props: { label: 'Customer discount', min: 0, max: 30, suffix: '%' }, bindings: { value: { source: 'input', ref: 'discount' } }, actions: { change: 'workspace.update_input' } },
      { id: 'marginTarget', type: 'slider', span: 4, props: { label: 'Margin target', min: 0, max: 60, suffix: '%' }, bindings: { value: { source: 'input', ref: 'marginTarget' } }, actions: { change: 'workspace.update_input' } },
      { id: 'rule', type: 'rulecheck', span: 4, props: { label: 'Margin ≥ target' } },
      { id: 'listRev', type: 'metric', span: 4, props: { label: 'List revenue (monthly)', format: 'currency-inr' }, bindings: { value: { source: 'input', ref: 'totalListRevenue' } } },
      { id: 'totalCost', type: 'metric', span: 4, props: { label: 'Cost of goods (monthly)', format: 'currency-inr' }, bindings: { value: { source: 'input', ref: 'totalCost' } } },
      { id: 'blendedMargin', type: 'metric', span: 4, props: { label: 'Blended margin', format: 'percent' }, bindings: { value: { source: 'input', ref: 'blendedMargin' } } },
      { id: 'byCategory', type: 'barchart', span: 6, props: { label: 'Monthly units by category', labelKey: 'category', valueKey: 'sum_monthly_units' }, bindings: { value: { source: 'node', ref: 'node.byCategory.output.groups' } } },
      { id: 'table', type: 'table', span: 6, props: { label: 'Grouped data', maxRows: 8 }, bindings: { value: { source: 'node', ref: 'node.byCategory.output.groups' } } },
      { id: 'export', type: 'export', span: 12, props: { label: 'Export verified scenario (JSON)' } },
    ],
  };
}

/** Ask the model for a plan via /api (Fireworks); null → deterministic fallback. */
export async function modelPlan(objective: string, capabilities: string[], profileSummary: string): Promise<{ plan: ExecutionPlan | null; servedModel: string | null }> {
  const { routed } = await import('@eagle/intelligence-router');
  try {
    const outcome = await routed<{ plan: ExecutionPlan }>(
      { apiBase: routerConfig.apiBase },
      { taskType: 'plan', complexity: 'medium', requiresVision: false, requiresTools: false, inputTokenBudget: 2000, outputTokenBudget: 1500, sessionId: 'eagle-live' },
      [
        {
          role: 'system',
          content:
            'You emit ONLY JSON: {"plan":{planId,workspaceId,revision,inputs:{name:{type,value,min,max,label}},nodes:[{id,capabilityId,input:{field:{source,ref,value}},dependencies,validators,timeoutMs,retryLimit,cachePolicy,approvalRequired}]}}. Use ONLY the given capability ids and their EXACT input field names. Nodes reference user inputs as {"source":"input","ref":"<inputName>"} and earlier outputs as {"source":"node","ref":"node.<id>.output.<field>"}.',
        },
        { role: 'user', content: `Objective: ${objective}\n\nCapabilities:\n${capabilities.join('\n')}\n\nData profile: ${profileSummary}` },
      ],
      { jsonSchemaHint: true, purpose: 'plan' },
    );
    if (outcome.data?.plan?.nodes?.length) return { plan: outcome.data.plan, servedModel: outcome.servedModel };
    return { plan: null, servedModel: outcome.servedModel };
  } catch {
    return { plan: null, servedModel: null };
  }
}
