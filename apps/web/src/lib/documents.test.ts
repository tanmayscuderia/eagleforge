/**
 * Unit — PDF merge is byte-level and honest: every page survives, in drop
 * order, as a real local PDF; a "merge" of one file is refused rather than
 * relabelled as a result.
 */
import { describe, expect, it } from 'vitest';
import { PDFDocument } from 'pdf-lib';
import { mergePdfs } from './documents';

async function makePdf(name: string, pages: number): Promise<File> {
  const doc = await PDFDocument.create();
  for (let i = 0; i < pages; i++) doc.addPage([300 + i, 400]);
  return new File([new Uint8Array(await doc.save())], name, { type: 'application/pdf' });
}

describe('document merge (DOC-MERGE)', () => {
  it('DOC-MERGE-01: merges PDFs byte-level — every page kept in drop order, as a local PDF File named after the first', async () => {
    const { file, numPages } = await mergePdfs([await makePdf('q1-invoice.pdf', 2), await makePdf('q2-invoice.pdf', 3)]);
    expect(numPages).toBe(5);
    expect(file.type).toBe('application/pdf');
    expect(file.name).toBe('q1-invoice +1 merged.pdf');
    const reopened = await PDFDocument.load(await file.arrayBuffer());
    expect(reopened.getPageCount()).toBe(5);
    // layout is preserved, not re-rendered: the distinct page widths survive in order
    expect(reopened.getPages().map((p) => Math.round(p.getWidth()))).toEqual([300, 301, 300, 301, 302]);
  });

  it('DOC-MERGE-02: refuses a merge of fewer than two PDFs instead of producing a relabelled copy', async () => {
    await expect(mergePdfs([await makePdf('solo.pdf', 1)])).rejects.toThrow(/at least two/);
  });
});
