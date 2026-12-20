/**
 * Approval proposals — audit P0 "approval exactness".
 *
 * `eagle.code.run.v1` runs MODEL-AUTHORED code. Every proposal is an immutable
 * record: an id, the exact input payload, and a fingerprint of code + tables.
 * The approval button the user sees is bound to ONE proposal id; when it is
 * clicked, `resolveApproval` compares that id with the CURRENT pending proposal
 * and with the chat + workspace that received it. A newer proposal always
 * supersedes the older one, so an old button can never approve a newer payload
 * (the previous single mutable slot let exactly that happen). The permit stays
 * one-shot and payload-bound, enforced inside the capability itself.
 */
import { textHash } from './hashing';

export interface ProposalOwner {
  sessionId: string;
  workspaceId: string;
}

export interface CodeProposal {
  /** Immutable id of THIS proposal — bound into its approval button. */
  id: string;
  capId: string;
  /** The exact input payload the user approves — code + input tables. */
  input: Record<string, unknown>;
  /** Fingerprint of {code, inputTables} — what the one-shot permit is bound to. */
  codeHash: string;
  /** Human-readable head of the code — the button shows the exact payload. */
  preview: string;
  /** The chat + workspace that received the proposal (an approval elsewhere is rejected). */
  owner?: ProposalOwner;
  createdAt: number;
}

/** One-line head of the code — the user approves what they can read. */
export function codePreview(code: string): string {
  const one = code.replace(/\s+/g, ' ').trim();
  return one.length > 44 ? `${one.slice(0, 44)}…` : one;
}

/** Fingerprint of the exact payload (code + input tables), normalized like the permit hash. */
export function codeFingerprint(code: string, inputTables?: unknown): string {
  const tables = inputTables && typeof inputTables === 'object' && Object.keys(inputTables as object).length ? inputTables : null;
  return textHash(JSON.stringify({ code, inputTables: tables }));
}

export function createCodeProposal(capId: string, input: Record<string, unknown>, owner?: ProposalOwner): CodeProposal {
  const code = String(input.code ?? '');
  return {
    id: crypto.randomUUID(),
    capId,
    input: { ...input },
    codeHash: codeFingerprint(code, input.inputTables),
    preview: codePreview(code),
    ...(owner ? { owner } : {}),
    createdAt: Date.now(),
  };
}

export type ApprovalResolution =
  | { ok: true; proposal: CodeProposal }
  | { ok: false; reason: 'missing' | 'stale' | 'owner'; proposalId: string; current: CodeProposal | null };

/**
 * Pure decision for an approval click. `proposalId` is the id the BUTTON was
 * rendered with (captured in its closure — never read from the mutable slot).
 */
export function resolveApproval(pending: CodeProposal | null, proposalId: string, clickOwner?: ProposalOwner): ApprovalResolution {
  if (!pending) return { ok: false, reason: 'missing', proposalId, current: null };
  if (pending.id !== proposalId) return { ok: false, reason: 'stale', proposalId, current: pending };
  if (pending.owner && clickOwner && (pending.owner.sessionId !== clickOwner.sessionId || pending.owner.workspaceId !== clickOwner.workspaceId)) {
    return { ok: false, reason: 'owner', proposalId, current: pending };
  }
  return { ok: true, proposal: pending };
}
