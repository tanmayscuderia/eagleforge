import { describe, expect, it } from 'vitest';
import { classifyDrop, familyOf } from './classifyDrop';

describe('classifyDrop — instant family intelligence', () => {
  it('csv and xlsx land in the table family (never hijacked by money-doc)', () => {
    expect(familyOf('roles.csv')).toBe('table');
    expect(familyOf('pay.xlsx')).toBe('table');
    const brief = classifyDrop(['citadel_roles.csv']);
    expect(brief.families[0]).toEqual({ family: 'table', count: 1, parseable: true });
    expect(brief.suggestedStudio).toBe('analytics');
  });
  it('invoice/statement names suggest the money intent', () => {
    expect(familyOf('AlphaSights-01Aug.pdf')).toBe('document');
    const brief = classifyDrop(['invoice_march.pdf', 'bank_statement.pdf']);
    expect(brief.moneyHint).toBe(true);
    expect(brief.suggestedStudio).toBe('document-money');
  });
  it('unsupported formats are detected honestly', () => {
    const brief = classifyDrop(['mystery.xyz']);
    expect(brief.families[0]?.family).toBe('unknown');
    expect(brief.families[0]?.parseable).toBe(false);
  });
  it('planned actions exist for every brief', () => {
    for (const brief of [classifyDrop(['a.csv']), classifyDrop(['x.pdf']), classifyDrop(['y.xyz'])]) {
      expect(brief.plannedActions.length).toBeGreaterThan(0);
      expect(brief.suggestedObjective.length).toBeGreaterThan(10);
    }
  });
});
