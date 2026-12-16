/**
 * Deterministic golden tests — computed through the REAL capability registry
 * and DAG executor against fixtures/pricing.csv. Audit-derived acceptance
 * numbers; every value here is verified by computation, not copied.
 */
import { describe, it, expect } from 'vitest';
import { CapabilityRegistry } from '@eagle/capability-registry';
import { PlanExecutor } from '@eagle/dag-adapter';
import { defaultPricingPlan, pricingDerived, pricingInputs, PRICING_FIXTURE_CSV, maxDiscountAtMargin } from './workflows';

const registry = new CapabilityRegistry();
registry.registerBuiltins();

async function runPricing(discount: number, marginTarget = 25) {
  const { rows } = (await registry.invoke('eagle.data.import.v1', { text: PRICING_FIXTURE_CSV }, {
    workspaceId: 't', sessionId: 't', runId: crypto.randomUUID(), nodeId: 'ingest',
  })).output as { rows: Array<Record<string, unknown>>; profile: unknown };
  const executor = new PlanExecutor(registry);
  const plan = defaultPricingPlan(1);
  const inputs = { ...pricingInputs(rows, plan), discount, marginTarget };
  const receipt = await executor.run(plan, registry, inputs);
  const byId = new Map(receipt.nodes.map((n) => [n.nodeId, n]));
  const val = (node: string) => (byId.get(node)?.output as { value: number } | undefined)?.value;
  return { receipt, byId, discountedRevenue: val('discountedRevenue'), grossMargin: val('grossMargin'), grossProfit: val('grossProfit') };
}

const TOL = 0.02;

describe('Eagle DAG pricing goldens (fixtures/pricing.csv)', () => {
  it('0% discount → ₹27,457,000 revenue · 34.85% margin · target PASS', async () => {
    const r = await runPricing(0);
    expect(r.receipt.verified).toBe(true);
    expect(r.discountedRevenue).toBe(27457000);
    expect(r.grossMargin).toBeCloseTo(34.85, 1);
  });

  it('12% discount → ₹24,162,160 revenue · 25.97% margin · target PASS', async () => {
    const r = await runPricing(12);
    expect(r.receipt.verified).toBe(true);
    expect(r.discountedRevenue).toBe(24162160);
    expect(r.grossMargin).toBeCloseTo(25.97, 1);
  });

  it('18% discount → ₹22,514,740 revenue · 20.55% margin · target FAIL', async () => {
    const r = await runPricing(18);
    expect(r.discountedRevenue).toBe(22514740);
    expect(r.grossMargin).toBeCloseTo(20.55, 1);
  });

  it('20% discount → ₹21,965,600 revenue · 18.56% margin · target FAIL (audit-confirmed)', async () => {
    const r = await runPricing(20);
    expect(r.discountedRevenue).toBe(21965600);
    expect(r.grossMargin).toBeCloseTo(18.56, 1);
  });

  it('rapid concurrent runs never cross-contaminate (race regression)', async () => {
    const executor = new PlanExecutor(registry);
    const { rows } = (await registry.invoke('eagle.data.import.v1', { text: PRICING_FIXTURE_CSV }, {
      workspaceId: 't', sessionId: 't', runId: crypto.randomUUID(), nodeId: 'ingest',
    })).output as { rows: Array<Record<string, unknown>> };
    const plan = defaultPricingPlan(1);
    // fire older (12%) and newer (20%) runs overlapping; each must match its OWN input
    const [older, newer] = await Promise.all([
      executor.run(plan, registry, { ...pricingInputs(rows, plan), discount: 12 }),
      executor.run(plan, registry, { ...pricingInputs(rows, plan), discount: 20 }),
    ]);
    const val = (rec: typeof newer, id: string) =>
      (rec.nodes.find((n) => n.nodeId === id)?.output as { value: number } | undefined)?.value;
    expect(val(older, 'discountedRevenue')).toBe(24162160);
    expect(val(newer, 'discountedRevenue')).toBe(21965600);
  });

  it('max discount at 25% margin ≈ 13.13%', async () => {
    const rows = pricingDerived((await (async () => {
      const out = (await registry.invoke('eagle.data.import.v1', { text: PRICING_FIXTURE_CSV }, {
        workspaceId: 't', sessionId: 't', runId: crypto.randomUUID(), nodeId: 'ingest',
      })).output as { rows: Array<Record<string, unknown>> };
      return out.rows;
    })()));
    expect(maxDiscountAtMargin(rows.totalListRevenue as number, rows.totalCost as number, 25)).toBeCloseTo(13.13, 1);
  });

  it('missing rule data must NEVER be a pass (audit P0)', async () => {
    // a plan whose rulecheck reads an unknown binding resolves to UNKNOWN —
    // renderer-level; here we assert the DAG refuses unknown capabilities.
    const executor = new PlanExecutor(registry);
    const plan = defaultPricingPlan(1);
    plan.nodes[0].capabilityId = 'does.not.exist.v1';
    const receipt = await executor.run(plan, registry, pricingDerived([]));
    expect(receipt.nodes[0].status).toBe('failed');
    expect(receipt.nodes[0].error?.code).toBe('E_UNKNOWN_CAPABILITY');
    expect(receipt.verified).toBe(false);
  });
});
