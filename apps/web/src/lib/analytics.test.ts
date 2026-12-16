/**
 * Dataset analytics + document ingestion tests.
 * Uses the committed citadel_roles_sample fixtures (public job-posting data);
 * the full 80-row file in tests/Test Data is exercised locally when present.
 */
import { describe, it, expect } from 'vitest';
import { readFileSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { CapabilityRegistry, profileTable } from '@eagle/capability-registry';
import { pickColumns, genericAnalysisPlan, genericWorkspaceSpec, detectShape } from './workflows';
import { assertSafeSqlPolicy } from './sqlPolicy';
import { xlsxToRows, rowsToCsv, dedupeFiles, pagesToCsv } from './documents';

const repoRoot = fileURLToPath(new URL('../../../../', import.meta.url));
const sampleCsv = readFileSync(`${repoRoot}fixtures/citadel_roles_sample.csv`, 'utf8');
const fullCsvPath = `${repoRoot}tests/Test Data/citadel_securities_80_roles_nov_2026.csv`;
const xlsxBytes = readFileSync(`${repoRoot}fixtures/citadel_roles_sample.xlsx`);

const ctx = { workspaceId: 'w', sessionId: 's', runId: 'r', nodeId: 'n' };

async function importRows(text: string): Promise<Array<Record<string, unknown>>> {
  const registry = new CapabilityRegistry();
  registry.registerBuiltins();
  const { output, validation } = await registry.invoke('eagle.data.import.v1', { text }, ctx);
  expect(validation.every((v) => v.valid)).toBe(true);
  return (output as { rows: Array<Record<string, unknown>> }).rows;
}

describe('blank-aware CSV profiling (citadel roles sample)', () => {
  it('types sparse numeric measures as numbers', async () => {
    const rows = await importRows(sampleCsv);
    expect(rows).toHaveLength(16);
    const profile = profileTable(rows);
    const byName = Object.fromEntries(profile.columns.map((c) => [c.name, c]));
    // '#'/Page remain numeric ids; pay columns are numeric despite 9/16 blanks
    expect(byName['#'].type).toBe('number');
    expect(byName['Page'].type).toBe('number');
    expect(byName['Minimum base pay'].type).toBe('number');
    expect(byName['Maximum base pay'].type).toBe('number');
    expect(byName['Minimum base pay'].filled).toBe(7);
    expect(byName['Role'].type).toBe('string');
  });

  it('picks Role family × Minimum base pay (avg) — not Role × #', async () => {
    const rows = await importRows(sampleCsv);
    const pick = pickColumns(profileTable(rows));
    expect(pick.groupBy).toBe('Role family');
    expect(pick.valueColumn).toBe('Minimum base pay');
    expect(pick.op).toBe('avg');
  });

  it('generates policy-safe SQL with quoted identifiers', async () => {
    const rows = await importRows(sampleCsv);
    const plan = genericAnalysisPlan(1, profileTable(rows), sampleCsv);
    const sql = plan.nodes[0].input.sql.value as string;
    expect(() => assertSafeSqlPolicy(sql, new Set())).not.toThrow();
    expect(sql).toContain('"Role family"');
    expect(sql).toContain('AVG(TRY_CAST("Minimum base pay" AS DOUBLE))');
    expect(sql).toContain('AS avg_minimum_base_pay');
    const spec = genericWorkspaceSpec(1, pickColumns(profileTable(rows)).groupBy, pickColumns(profileTable(rows)).valueColumn, pickColumns(profileTable(rows)).op);
    expect(spec.components.find((c) => c.id === 'breakdown')?.props.valueKey).toBe('avg_minimum_base_pay');
    expect(spec.components.find((c) => c.id === 'breakdown')?.props.label).toBe('Average Minimum base pay by Role family');
  });

  it('keeps the pricing fixture on the pricing shape (regression)', async () => {
    const rows = await importRows(readFileSync(`${repoRoot}fixtures/pricing.csv`, 'utf8'));
    expect(detectShape(profileTable(rows))).toBe('pricing');
  });
});

describe('full 80-row file (local, skipped in CI)', () => {
  it.skipIf(!existsSync(fullCsvPath))('profiles and picks columns on the real dataset', async () => {
    const rows = await importRows(readFileSync(fullCsvPath, 'utf8'));
    expect(rows).toHaveLength(80);
    const pick = pickColumns(profileTable(rows));
    expect(pick.groupBy).toBe('Role family');
    expect(['Minimum base pay', 'Maximum base pay']).toContain(pick.valueColumn);
  });
});

describe('XLSX ingestion', () => {
  it('parses the committed workbook into typed rows', async () => {
    const rows = await xlsxToRows(xlsxBytes as unknown as Blob);
    expect(rows).toHaveLength(16);
    expect(Object.keys(rows[0])).toContain('Minimum base pay');
    const profile = profileTable(rows);
    const minPay = profile.columns.find((c) => c.name === 'Minimum base pay');
    expect(minPay?.type).toBe('number');
    expect(minPay?.filled).toBe(7);
    // round-trips through the CSV ingest path (cells with commas get RFC-4180 quoting)
    const csv = rowsToCsv(rows);
    expect(csv).toContain('"Gurugram, Sydney"');
    expect(csv.split('\n')).toHaveLength(17);
  });
});

describe('drop pipeline helpers', () => {
  it('dedupes files arriving via dt.files + entry traversal', () => {
    const mk = (name: string, size: number, mtime: number) => ({ name, size, lastModified: mtime }) as File;
    const a = mk('a.pdf', 100, 1);
    const out = dedupeFiles([a, { ...a } as File, mk('b.csv', 5, 2)]);
    expect(out.map((f) => f.name)).toEqual(['a.pdf', 'b.csv']);
  });

  it('serializes pages to RFC-4180 CSV for DuckDB registration', () => {
    const csv = pagesToCsv([
      { page: 1, text: 'He said "run", then left,\nquietly' },
      { page: 2, text: 'plain text' },
    ]);
    expect(csv.split('\n')[0]).toBe('page,text');
    expect(csv).toContain('1,"He said ""run"", then left,\nquietly"');
    expect(csv).toContain('2,plain text');
  });

  it('accepts SELECT over a registered document table', () => {
    expect(() => assertSafeSqlPolicy("SELECT page, text FROM data_abc123 WHERE text ILIKE '%x'", new Set())).not.toThrow();
    expect(() => assertSafeSqlPolicy('DROP TABLE data_abc123', new Set())).not.toThrow(); // data_ tables droppable
  });
});