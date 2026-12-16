import { describe, it, expect } from 'vitest';
import { compilePacket, packetSystemText } from '@eagle/context-fabric';
import type { WorldState } from '@eagle/contracts';

const world = {
  sessionId: 's-test',
  intent: { objective: 'enterprise pricing calculator with a minimum margin of 25%', successCriteria: [] },
} as unknown as WorldState;

const tools = [
  { id: 'eagle.data.sql.v1', description: 'Run read-only SQL', inputs: 'csvText, sql', remote: false },
  { id: 'eagle.documents.ocr.v1', description: 'Server-side OCR', inputs: '', remote: true },
  { id: 'jellykit.audio.trim.v1', description: 'Trim audio', inputs: 'file, startSec, endSec', remote: false },
];

const packet = compilePacket(world, {
  objective: 'price margin',
  tools,
  dataProfile: {
    kind: 'table',
    rows: 12,
    columns: ['category', 'price'],
    columnStats: { price: { type: 'number', distinct: 12, missing: 0, min: 10, max: 99 } },
  },
  memory: [{ at: new Date().toISOString(), kind: 'compose', text: 'pricing via glm' }],
});

describe('CONTEXT-UNIT: context packet v2', () => {
  it('CONTEXT-UNIT-001: packet carries the FULL tool inventory — local + eagle remote + jellykit', () => {
    expect(packet.tools.map((t) => t.id)).toContain('eagle.documents.ocr.v1');
    expect(packet.tools.map((t) => t.id)).toContain('jellykit.audio.trim.v1');
    expect(packet.tools.find((t) => t.id === 'eagle.documents.ocr.v1')?.remote).toBe(true);
  });

  it('CONTEXT-UNIT-002: packet carries session memory events', () => {
    expect(packet.memory.some((m) => m.kind === 'compose')).toBe(true);
  });

  it('CONTEXT-UNIT-003: system text lists exact tool ids, the aggregate data profile and memory — never sample values', () => {
    const text = packetSystemText(packet, ['eagle.data.sql.v1']);
    expect(text).toContain('eagle.data.sql.v1');
    expect(text).toContain('"rows":12');
    expect(text).toContain('[compose] pricing via glm');
    expect(text).not.toMatch(/samples/i);
  });

  it('CONTEXT-UNIT-004: the selected-tool filter narrows the inventory in the compose system text', () => {
    const text = packetSystemText(packet, ['jellykit.audio.trim.v1']);
    expect(text).toContain('jellykit.audio.trim.v1');
    expect(text).not.toContain('eagle.data.sql.v1 —');
  });
});
