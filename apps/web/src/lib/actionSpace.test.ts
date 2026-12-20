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
import { makeLocalTranscribeCap } from './localTranscribe';
import { codeRunCap, validateUserCode, capRows, rowsToCsv, issueCodePermit, revokeCodePermits } from './codeCapability';
import type { FileKind } from './detect';

function buildRegistry(): CapabilityRegistry {
  const registry = new CapabilityRegistry();
  registry.registerBuiltins();
  const resolveNone = () => null;
  registry.register(makeTranscribeCap(resolveNone));
  registry.register(makeLocalTranscribeCap(resolveNone));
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

  it('AGENT-UNIT-025: the oracle prefers the KEYLESS path — "transcribe" resolves to the local whisper, the remote cap stays key-honest', () => {
    const registry = buildRegistry();
    // no keys anywhere: transcription is STILL possible — via the local, in-browser whisper
    const verdict = checkFeasibility(registry, 'transcribe this call recording', { hasModelKey: false, hasFireworksKey: false });
    expect(verdict.verdict).toBe('now');
    expect(verdict.id).toBe('eagle.audio.transcribe.local.v1');
    expect(verdict.detail).toContain('no key');
    // the REMOTE cap never lies about its own key class — it stays needs-key without Fireworks
    expect(tierOf(registry.get('eagle.audio.transcribe.v1')!, { hasModelKey: true, hasFireworksKey: false })).toBe('needs-key');
    expect(tierOf(registry.get('eagle.audio.transcribe.v1')!, { hasModelKey: true, hasFireworksKey: true })).toBe('local');
    // with a Fireworks path available, whisper-v3 (top hit) runs now too
    const withFw = checkFeasibility(registry, 'transcribe this call recording', FW_KEY);
    expect(withFw.verdict).toBe('now');
    // gateway class stays honest — semantic search has no local sibling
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
    let msg = '';
    try { await withFile.execute({}, { workspaceId: 'w', sessionId: 's', runId: 'r', nodeId: 'n', credentials: { apiBase: '/x' } }); } catch (e) { msg = (e as Error).message; }
    expect(msg).toContain('E_NEEDS_KEY');
    // the E_NEEDS_KEY message names the KEYLESS alternative — the model can self-correct
    expect(msg).toContain('eagle.audio.transcribe.local.v1');
    vi.stubGlobal('fetch', vi.fn(async () => new Response(JSON.stringify({ text: 'hello from the meeting', model: 'whisper-v3' }), { status: 200 })));
    const out = (await withFile.execute({}, { workspaceId: 'w', sessionId: 's', runId: 'r', nodeId: 'n', credentials: { apiBase: '/x' } })) as { text: string; servedBy: string };
    expect(out.text).toBe('hello from the meeting');
    expect(out.servedBy).toBe('whisper-v3');
    expect((await withFile.validate!(out)).valid).toBe(true);
  });

  it('AGENT-UNIT-030: the local transcriber is the keyless path — catalogued local, fileRef-honest, never needs a key', () => {
    const registry = buildRegistry();
    const cap = registry.get('eagle.audio.transcribe.local.v1')!;
    expect(cap.requires).toBeUndefined(); // NO key class — runs with zero keys
    expect(cap.tags).toContain('local');
    expect(cap.description).toContain('no key');
    expect(tierOf(cap, { hasModelKey: false, hasFireworksKey: false })).toBe('local');
    // honest typed failure when no media is loaded (agent path)
    void expect(cap.execute({}, { workspaceId: 'w', sessionId: 's', runId: 'r', nodeId: 'n' })).rejects.toThrow(/E_NO_FILE/);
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
    await issueCodePermit('return 1');
    await expect(codeRunCap.execute({ code: 'return 1' }, { workspaceId: 'w', sessionId: 's', runId: 'r', nodeId: 'n' })).rejects.toThrow(/E_SANDBOX_UNAVAILABLE/);
  });

  it('CODE-UNIT-003: approval is ONE-SHOT and bound to the exact payload — no session-wide flag (audit P0-06)', async () => {
    const ctx = { workspaceId: 'w', sessionId: 's', runId: 'r', nodeId: 'n' };
    revokeCodePermits();
    // no permit → the capability itself refuses (every path: loop, plan node, chip, direct invoke)
    await expect(codeRunCap.execute({ code: 'return 1' }, ctx)).rejects.toThrow(/E_APPROVAL_REQUIRED/);
    // a permit for payload A does not unlock payload B
    await issueCodePermit('return 1');
    await expect(codeRunCap.execute({ code: 'return 2' }, ctx)).rejects.toThrow(/E_APPROVAL_REQUIRED/);
    // a permit is bound to the input tables too
    await expect(codeRunCap.execute({ code: 'return 1', inputTables: { t: [{ a: 1 }] } }, ctx)).rejects.toThrow(/E_APPROVAL_REQUIRED/);
    // the matching permit is consumed exactly once
    const exhausted = await codeRunCap.execute({ code: 'return 1' }, ctx).then(() => false, (e: Error & { code?: string }) => e.code);
    expect(exhausted).not.toBe('E_APPROVAL_REQUIRED'); // it got PAST the gate (fails later at the sandbox in this env)
    await expect(codeRunCap.execute({ code: 'return 1' }, ctx)).rejects.toThrow(/E_APPROVAL_REQUIRED/);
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

  it('KIT-EMB-01: kit-embed-tagged tools are never advertised as plan-callable — only the embed bridge is', () => {
    const registry = buildRegistry();
    const makeKitCap = (id: string, tags: string[]): Parameters<CapabilityRegistry['register']>[0] => ({
      id,
      version: '0.2.0',
      description: 'a kit tool',
      category: 'data',
      tags,
      inputSchema: { type: 'object' },
      outputSchema: { type: 'object' },
      accepts: ['*'],
      produces: ['*'],
      executionTarget: 'browser-main',
      deterministic: true,
      cacheable: true,
      effects: 'none',
      timeoutMs: 15000,
      kitEmbed: { category: 'calc', slug: 'cagr' },
      async execute() {
        throw new Error('must not run headlessly');
      },
    });
    // v2 tags: headless tools carry 'headless', embed-only ones 'kit-embed'.
    registry.register(makeKitCap('jellykit.calc.cagr', ['jellykit', 'eaglekit', 'calc', 'headless']));
    registry.register(makeKitCap('jellykit.text.word-counter', ['jellykit', 'eaglekit', 'text', 'kit-embed']));
    const catalog = catalogBlock(registry, ZAI_ONLY);
    // the embed-only tool's tier label names the embed road, not direct execution
    expect(catalog).toContain('jellykit.embed.run.v1');
    // feasibility (plan-executable set) excludes the embed-only tool
    const block = renderFeasibilityBlock(registry, ['audio'], ZAI_ONLY);
    expect(block).not.toContain('jellykit.text.word-counter');
    // the oracle never calls the embed-only tool executable now: either it
    // answers with the embed road, or the keyless-preference path picked a
    // DIFFERENT, genuinely runnable tool
    const verdict = checkFeasibility(registry, 'jellykit.text.word-counter', ZAI_ONLY);
    if (verdict.id === 'jellykit.text.word-counter') {
      expect(verdict.verdict).toBe('ui-only');
      expect(JSON.stringify(verdict)).toContain('jellykit.embed.run.v1');
    } else {
      expect(verdict.verdict).toBe('now');
      expect(verdict.id).not.toContain('word-counter');
    }
    // tierOf agrees for both tag spellings (v1 compat)
    expect(tierOf(makeKitCap('x', ['kit-embed']), ZAI_ONLY)).toBe('ui-only');
    expect(tierOf(makeKitCap('y', ['ui-only']), ZAI_ONLY)).toBe('ui-only');
  });
});
