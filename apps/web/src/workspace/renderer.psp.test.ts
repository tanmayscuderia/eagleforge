/**
 * Phase 4 perspective power-up — pure helpers behind the live pivot.
 * UI-ARCH-08: the pivot config builder never invents columns (honest config —
 * Perspective silently renders nothing for unknown columns).
 */
import { describe, expect, it } from 'vitest';
import { buildPivotConfig, pivotClickKey } from './renderer';

describe('PIVOT-UNIT-001: buildPivotConfig', () => {
  const first = { category: 'Software engineering', records: 6, avg_minimum_base_pay: 138166.67 };

  it('applies row + value + agg in the Perspective 5.9 vocabulary when the columns exist', () => {
    expect(buildPivotConfig('category', 'avg_minimum_base_pay', 'avg', first)).toEqual({
      group_by: ['category'],
      columns: ['avg_minimum_base_pay'],
      aggregates: { avg_minimum_base_pay: 'avg' },
    });
  });

  it('drops pivot dimensions that do not exist in the bound data (no invented columns)', () => {
    // the aggregate renames the group column — an input-name spec must degrade honestly
    expect(buildPivotConfig('Role family', 'revenue', 'sum', first)).toEqual({});
  });

  it('supports row-only and value-only configurations', () => {
    expect(buildPivotConfig('category', '', 'sum', first)).toEqual({ group_by: ['category'] });
    expect(buildPivotConfig('', 'records', 'avg', first)).toEqual({ columns: ['records'], aggregates: { records: 'avg' } });
  });

  it('produces nothing without data (rows arrive when the node completes)', () => {
    expect(buildPivotConfig('category', 'records', 'sum', undefined)).toEqual({});
  });
});

describe('PIVOT-UNIT-002: pivotClickKey (cross-filter selection mapping)', () => {
  it('prefers the pivot-dimension column (unpivoted datagrid clicks)', () => {
    expect(pivotClickKey({ row: { region: 'EMEA', revenue: 1200 } }, 'region')).toBe('EMEA');
  });

  it('uses the deepest __ROW_PATH__ entry for pivoted chart clicks', () => {
    expect(pivotClickKey({ row: { __ROW_PATH__: ['EMEA', 'Germany'], 'revenue.sum': 1200 } }, 'region')).toBe('Germany');
  });

  it('falls back to a single-entry __ROW_PATH__ when the dimension column is absent', () => {
    expect(pivotClickKey({ row: { __ROW_PATH__: ['x'], revenue: 1200 } }, '')).toBe('x');
  });

  it('skips null/undefined values and never returns __ROW_PATH__ itself', () => {
    expect(pivotClickKey({ row: { __ROW_PATH__: ['x'], revenue: null, units: 3 } }, 'region')).toBe('x');
    expect(pivotClickKey({ row: {} }, 'region')).toBe('');
  });

  it('tolerates a missing detail entirely (best-effort selection)', () => {
    expect(pivotClickKey(undefined, 'region')).toBe('');
  });
});
