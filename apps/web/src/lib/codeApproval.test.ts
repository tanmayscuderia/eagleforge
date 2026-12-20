import { describe, it, expect } from 'vitest';
import { createCodeProposal, resolveApproval, codeFingerprint, codePreview } from './codeApproval';

const ownerA = { sessionId: 'chat-A', workspaceId: 'ws-A' };
const ownerB = { sessionId: 'chat-B', workspaceId: 'ws-B' };

describe('APPR-UNIT: approval exactness (lib/codeApproval)', () => {
  it('APPR-UNIT-01: a proposal is immutable and shows the EXACT payload — preview, fingerprint, owner', () => {
    const p = createCodeProposal('eagle.code.run.v1', { code: 'return { value: 1 }  // margin', inputTables: { t: [{ a: 1 }] } }, ownerA);
    expect(p.capId).toBe('eagle.code.run.v1');
    expect(p.preview).toContain('return { value: 1 }');
    expect(p.preview.length).toBeLessThanOrEqual(45);
    expect(p.codeHash).toHaveLength(16);
    expect(p.owner).toEqual(ownerA);
    // the payload is a copy — later mutation of the caller's object cannot change what was approved
    const input = { code: 'return 1' };
    const q = createCodeProposal('eagle.code.run.v1', input);
    input.code = 'return 2';
    expect(q.input.code).toBe('return 1');
  });

  it('APPR-UNIT-02: an OLD button can never approve a NEWER payload — stale, missing and foreign-owner clicks are rejected', () => {
    const x = createCodeProposal('eagle.code.run.v1', { code: "return { value: 'X' }" }, ownerA);
    const y = createCodeProposal('eagle.code.run.v1', { code: "return { value: 'Y' }" }, ownerA);
    expect(resolveApproval(y, x.id, ownerA)).toMatchObject({ ok: false, reason: 'stale', current: y }); // X's button after Y superseded it
    expect(resolveApproval(null, x.id, ownerA)).toMatchObject({ ok: false, reason: 'missing' });
    expect(resolveApproval(y, y.id, ownerB)).toMatchObject({ ok: false, reason: 'owner' }); // another chat/workspace cannot approve it
    const ok = resolveApproval(y, y.id, ownerA);
    expect(ok.ok).toBe(true);
    if (ok.ok) expect(ok.proposal.id).toBe(y.id);
    expect(resolveApproval(y, x.id)).toMatchObject({ ok: false, reason: 'stale' }); // no owner supplied → still id-bound
  });

  it('APPR-UNIT-03: the fingerprint is bound to code + tables, normalized like the permit hash (empty tables = no tables)', () => {
    const a = codeFingerprint('return 1', undefined);
    expect(a).toBe(codeFingerprint('return 1', {}));
    expect(a).toBe(codeFingerprint('return 1', null));
    expect(a).not.toBe(codeFingerprint('return 2'));
    expect(a).not.toBe(codeFingerprint('return 1', { t: [{ a: 1 }] }));
    expect(codePreview('   return   1 \n  ')).toBe('return 1');
  });
});
