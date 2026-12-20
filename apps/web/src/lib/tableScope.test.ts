import { describe, it, expect } from 'vitest';
import { TableScope } from './tableScope';

describe('SCOPE-UNIT: DuckDB catalog is workspace-scoped (MEM-02)', () => {
  it('SCOPE-UNIT-01: a table is visible only to the workspace that registered it (identical content may serve several)', () => {
    const s = new TableScope();
    s.join('data_aaaa1111', 'ws-A');
    s.join('sales_total', 'ws-A');
    expect(s.owns('data_aaaa1111', 'ws-A')).toBe(true);
    expect(s.owns('DATA_AAAA1111', 'ws-A')).toBe(true); // case-insensitive like the engine
    expect(s.owns('data_aaaa1111', 'ws-B')).toBe(false);
    expect(s.owns('never_registered', 'ws-B')).toBe(true); // unscoped (pre-scoping) tables stay visible
    s.join('data_aaaa1111', 'ws-B'); // same CSV dropped in another workspace
    expect(s.owns('data_aaaa1111', 'ws-B')).toBe(true);
    expect(s.owns('sales_total', 'ws-B')).toBe(false);
    expect(s.all().sort()).toEqual(['data_aaaa1111', 'sales_total']);
  });

  it('SCOPE-UNIT-02: SQL naming a foreign table is rejected before the engine (E_SQL_SCOPE); own tables pass', () => {
    const s = new TableScope();
    s.join('data_aaaa1111', 'ws-A');
    s.join('secret_ledger', 'ws-A');
    const reject = (sql: string, ws = 'ws-B') => {
      try { s.assertSqlScoped(sql, ws); return null; } catch (e) { return (e as { code?: string }).code ?? 'thrown'; }
    };
    expect(reject('SELECT * FROM secret_ledger')).toBe('E_SQL_SCOPE');
    expect(reject('SELECT count(*) FROM "secret_ledger" WHERE 1=1')).toBe('E_SQL_SCOPE');
    expect(reject('WITH x AS (SELECT * FROM data_aaaa1111) SELECT * FROM x JOIN secret_ledger')).toBe('E_SQL_SCOPE');
    expect(reject('SELECT * FROM secret_ledger', 'ws-A')).toBeNull(); // the owner may query it
    expect(reject('SELECT 1')).toBeNull();
    expect(reject('SELECT * FROM secret_ledger_v2')).toBeNull(); // a different identifier, not a substring
  });

  it('SCOPE-UNIT-03: forgetting a workspace releases only the tables nobody else owns', () => {
    const s = new TableScope();
    s.join('data_shared', 'ws-A');
    s.join('data_shared', 'ws-B');
    s.join('only_a', 'ws-A');
    expect(s.forget('ws-A').sort()).toEqual(['only_a']);
    expect(s.owns('data_shared', 'ws-B')).toBe(true);
    expect(s.forget('ws-B').sort()).toEqual(['data_shared']);
    expect(s.all()).toEqual([]);
  });
});
