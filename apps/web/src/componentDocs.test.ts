import { describe, expect, it } from 'vitest';
import { WORKSPACE_COMPONENT_TYPES } from '@eagle/contracts';
import { COMPONENT_DOCS, COMPONENT_TYPES } from './workspace/renderer';

describe('component vocabulary drift guard (DOC-04)', () => {
  it('contracts array == renderer registry == COMPONENT_DOCS — one vocabulary, no drift', () => {
    expect([...WORKSPACE_COMPONENT_TYPES].sort()).toEqual([...COMPONENT_TYPES].sort());
    expect(Object.keys(COMPONENT_DOCS).sort()).toEqual([...WORKSPACE_COMPONENT_TYPES].sort());
  });
  it('every component doc is prompt-grade (description + props + bindings)', () => {
    for (const [id, doc] of Object.entries(COMPONENT_DOCS)) {
      expect(doc.description.length, id).toBeGreaterThan(10);
      expect(doc.props.length, id).toBeGreaterThan(3);
      expect(doc.bindings.length, id).toBeGreaterThan(0);
    }
  });
});
