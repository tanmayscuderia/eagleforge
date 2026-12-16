/** SQL policy tests — the dynamic-tables contract (audit §13). */
import { describe, it, expect } from 'vitest';
import { assertSafeSqlPolicy } from './sqlPolicy';

describe('SQL policy (dynamic tables)', () => {
  it('allows plain SELECT and WITH', () => {
    expect(() => assertSafeSqlPolicy('SELECT * FROM t', new Set())).not.toThrow();
    expect(() => assertSafeSqlPolicy('WITH x AS (SELECT 1) SELECT * FROM x', new Set())).not.toThrow();
  });

  it('allows CREATE TABLE <name> AS SELECT (controlled CTAS)', () => {
    expect(() => assertSafeSqlPolicy('CREATE TABLE margin_by_region AS SELECT region, SUM(m) FROM data_abc GROUP BY 1', new Set())).not.toThrow();
  });

  it('rejects bad table names', () => {
    expect(() => assertSafeSqlPolicy('CREATE TABLE 9bad AS SELECT 1', new Set())).toThrow();
    expect(() => assertSafeSqlPolicy('CREATE TABLE "weird name" AS SELECT 1', new Set())).toThrow();
  });

  it('rejects writes: INSERT/UPDATE/DELETE/DDL beyond CTAS/ATTACH/PRAGMA/COPY', () => {
    for (const sql of ['INSERT INTO t VALUES (1)', 'UPDATE t SET a=1', 'DELETE FROM t', 'DROP TABLE t', 'ALTER TABLE t ADD c INT', "ATTACH 'x.db' AS y", 'PRAGMA version', 'COPY t TO out.csv']) {
      expect(() => assertSafeSqlPolicy(sql, new Set()), sql).toThrow();
    }
  });

  it('allows DROP only for workspace-created tables', () => {
    expect(() => assertSafeSqlPolicy('DROP TABLE margin_by_region', new Set(['margin_by_region']))).not.toThrow();
    expect(() => assertSafeSqlPolicy('DROP TABLE data_abc', new Set())).not.toThrow();
    expect(() => assertSafeSqlPolicy('DROP TABLE strangers', new Set())).toThrow(/workspace-created/);
  });

  it('rejects CTAS with smuggled write statements in the body', () => {
    expect(() => assertSafeSqlPolicy('CREATE TABLE x AS SELECT * FROM t; DELETE FROM t', new Set())).toThrow();
    expect(() => assertSafeSqlPolicy("CREATE TABLE x AS SELECT * FROM read_csv_auto('s3://evil')", new Set())).toThrow(/local tables|SELECT/);
  });
});
