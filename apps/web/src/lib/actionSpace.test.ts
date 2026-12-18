/**
 * The regression armor for the capability-id incident: the agent's entire
 * sense of possibility (catalog, oracle, guards) must be DERIVED from the
 * registry — every advertised id resolves, key classes are honest, and the
 * hallucinated id from the incident now self-corrects on the first failure.
 */
import { describe, it, expect, vi, afterEach } from 'vitest';
import { CapabilityRegistry } from '@eagle/capability-registry';
import { AGENT_TOOLS } from './agentLoop';
import { catalogBlock, listCapabilities, resolveAsk, nearestIds, unknownCapabilitySummary, tierOf } from './actionSpace';
import { capabilitiesForKind, renderFeasibilityBlock, checkFeasibility, suggestCapabilities } from './feasibility';
import { makeTranscribeCap, makeSpectrogramCap, makeTtsCap } from './sttCapability';
import { codeRunCap, validateUserCode, capRows, rowsToCsv } from './codeCapability';
import type { FileKind } from './detect';

function buildRegistry(): CapabilityRegistry {
  const registry = new CapabilityRegistry();
  registry.registerBuiltins();
  const resolveNone = () => null;
  registry.register(makeTranscribeCap(resolveNone));
  registry.register(makeSpectrogramCap(resolveNone));
  registry.register(makeTtsCap());
  registry.register(codeRunCap);
  return registry;
}

const ZAI_ONLY = { hasModelKey: true, hasFireworksKey: false }; // a z.ai key runs the copilot, NOT STT
const FW_KEY = { hasModelKey: true, hasFireworksKey: true };

describe('ACTION-SPACE: the agent reads only registry truth', () => {
  afterEach(() => vi.unstubAllGlobals());

  it('AGENT-UNIT-024: id-space invariant — every advertised id resolves in the registry; op.* chip ids are gone', () => {
    const registry = buildRegistry();
    const catalog = catalogBlock(registry, ZAI_ONLY);
    const idMatches = catalog.match(/[a-z][a-z0-9._]*\.(?:v\d+|ui-only)/g) ?? [];
    expect(idMatches.length).toBeGreaterThan(5);
    for (const id of idMatches) expect(registry.get(id), `catalog advertised unregistered id ${id}`).toBeTruthy();
    expect(catalog).not.toMatch(/\bop\.[a-z]/); // the fake chip ids can never come back
    expect(catalog).toContain('eagle.audio.transcribe.v1');
    expect(catalog).toContain('CLOSED');
    for (const listing of listCapabilities(registry, undefined, ZAI_ONLY)) expect(registry.get(listing.id)).toBeTruthy();
    for (const kind of ['csv', 'pdf', 'audio', 'video', 'image', 'zip'] as FileKind[]) {
      for (const entry of capabilitiesForKind(registry, kind, ZAI_ONLY)) expect(registry.get(entry.id), `feasibility advertised ${entry.id}`).toBeTruthy();
    }
    expect(AGENT_TOOLS.map((t) => t.name)).toContain('list_capabilities');
    expect(AGENT_TOOLS.find((t) => t.name === 'run_capability')?.description).toContain('CLOSED');
  });

  it('AGENT-UNIT-025: the verdict matrix is key-class honest — z.ai-only STT is needs(FIREWORKS), fw-key STT is now', () => {
    const registry = buildRegistry();
    const needs = checkFeasibility(registry, 'transcribe this call recording', ZAI_ONLY);
    expect(needs.verdict).toBe('needs');
    expect(needs.id).toBe('eagle.audio.transcribe.v1');
    expect(needs.detail).toContain('FIREWORKS');
    expect(needs.detail).not.toContain('executable right now');
    const now = checkFeasibility(registry, 'transcribe this call recording', FW_KEY);
    expect(now.verdict).toBe('now');
    expect(now.id).toBe('eagle.audio.transcribe.v1');
    const gw = resolveAsk(registry, 'semantic search across indexed documents', ZAI_ONLY);
    expect(gw.verdict).toBe('gateway');
    expect(tierOf(registry.get('eagle.search.query.v1')!, ZAI_ONLY)).toBe('gateway');
  });

  it('AGENT-UNIT-026: the incident id self-corrects — unknown guard returns nearest REAL ids, op.* gets retirement guidance', () => {
    const registry = buildRegistry();
    const hallucinated = unknownCapabilitySummary(registry, 'jellykit.audio.transcribe.v1');
    expect(hallucinated).toContain('CLOSED');
    expect(hallucinated).toContain('eagle.audio.transcribe.v1'); // did-you-mean lands on the REAL id
    const opChip = unknownCapabilitySummary(registry, 'op.audio.transcribe');
    expect(opChip).toContain('not a capability');
    expect(opChip).toContain('list_capabilities');
    expect(unknownCapabilitySummary(registry, 'eagle.audio.transcribe.v1')).toBeNull();
    expect(nearestIds(registry, 'audio transcribe')).toContain('eagle.audio.transcribe.v1');
  });

  it('AGENT-UNIT-027: STT throws honest typed failures — E_NO_FILE without media, E_NEEDS_KEY on a 503, real text on success', async () => {
    const registry = buildRegistry();
    const cap = registry.get('eagle.audio.transcribe.v1')!;
    expect(cap.requires).toBe('fireworks-key');
    await expect(cap.execute({}, { workspaceId: 'w', sessionId: 's', runId: 'r', nodeId: 'n', credentials: { apiBase: '/x' } })).rejects.toThrow(/E_NO_FILE/);
    const withFile = makeTranscribeCap(() => new File([new Uint8Array([1, 2, 3])], 'call.wav', { type: 'audio/wav' }));
    vi.stubGlobal('fetch', vi.fn(async () => new Response(JSON.stringify({ error: 'no key' }), { status: 503 })));
    await expect(withFile.execute({}, { workspaceId: 'w', sessionId: 's', runId: 'r', nodeId: 'n', credentials: { apiBase: '/x' } })).rejects.toThrow(/E_NEEDS_KEY/);
    vi.stubGlobal('fetch', vi.fn(async () => new Response(JSON.stringify({ text: 'hello from the meeting', model: 'whisper-v3' }), { status: 200 })));
    const out = (await withFile.execute({}, { workspaceId: 'w', sessionId: 's', runId: 'r', nodeId: 'n', credentials: { apiBase: '/x' } })) as { text: string; servedBy: string };
    expect(out.text).toBe('hello from the meeting');
    expect(out.servedBy).toBe('whisper-v3');
    expect((await withFile.validate!(out)).valid).toBe(true);
  });

  it('CODE-UNIT-001: the code interpreter is catalogued honestly and its pure caps hold', () => {
    const registry = buildRegistry();
    const cap = registry.get('eagle.code.run.v1')!;
    expect(cap.effects).toBe('local-write'); // ONLY via the controlled CTAS path
    expect(cap.executionTarget).toBe('browser-worker');
    expect(cap.description).toContain('approvalRequired');
    expect(validateUserCode('').ok).toBe(false);
    expect(validateUserCode('x'.repeat(25_000)).ok).toBe(false);
    expect(validateUserCode('return {value: 1}').ok).toBe(true);
    const many = [{ a: 1 }, { a: 2 }].concat(Array.from({ length: 6000 }, (_, i) => ({ a: i })));
    const capped = capRows(many);
    expect(capped.truncated).toBe(true);
    expect(capped.rows.length).toBe(5000);
    expect(rowsToCsv([{ name: 'a"b', v: 2 }])).toContain('"a""b"');
  });

  it('CODE-UNIT-002: outside a browser-worker env the sandbox fails HONESTLY — never a fake result', async () => {
    if (typeof Worker !== 'undefined') return; // browser-like env — the real path is E2E-covered
    await expect(codeRunCap.execute({ code: 'return 1' }, { workspaceId: 'w', sessionId: 's', runId: 'r', nodeId: 'n' })).rejects.toThrow(/E_SANDBOX_UNAVAILABLE/);
  });

  it('AGENT-UNIT-029: capability options are DERIVED per file kind — local first, every id registered, STT tier follows keys', () => {
    const registry = buildRegistry();
    const audio = suggestCapabilities(registry, 'audio', FW_KEY, 8);
    expect(audio.length).toBeGreaterThan(2);
    for (const s of audio) expect(registry.get(s.id)).toBeTruthy();
    expect(audio[0].tier).toBe('local'); // executable-first ordering
    expect(audio.map((s) => s.id)).toContain('eagle.audio.transcribe.v1');
    // with only a z.ai key the SAME suggestion honestly reports needs-key
    const audioZai = suggestCapabilities(registry, 'audio', ZAI_ONLY, 8);
    expect(audioZai.find((s) => s.id === 'eagle.audio.transcribe.v1')?.tier).toBe('needs-key');
    // tables suggest data caps, not audio caps
    const tableIds = suggestCapabilities(registry, 'csv', FW_KEY, 8).map((s) => s.id);
    expect(tableIds.some((id) => id.startsWith('eagle.data.'))).toBe(true);
    expect(tableIds).not.toContain('eagle.audio.transcribe.v1');
  });

  it('AGENT-UNIT-028: the derived feasibility block names unlocks verbatim and stays registry-bound', () => {
    const registry = buildRegistry();
    const block = renderFeasibilityBlock(registry, ['audio'], ZAI_ONLY);
    expect(block).toContain('INGESTED FILE KINDS: audio');
    expect(block).toContain('eagle.audio.transcribe.v1');
    expect(block).toContain('FIREWORKS');
    expect(block).toContain('EXECUTABLE NOW');
    const line = block.split('\n').find((l) => l.includes('eagle.audio.transcribe.v1')) ?? '';
    expect(line).toContain('unlock:');
  });
});
