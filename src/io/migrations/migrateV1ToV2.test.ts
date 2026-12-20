// Checks that version 1 files open as version 2 with frames, rectangles and child lists.
import { migrateV1ToV2 } from './migrateV1ToV2';

describe('migrateV1ToV2', () => {
  it('keeps frames as frames, turns other layers into rectangles and lists children', () => {
    const result = migrateV1ToV2({
      formatVersion: 1,
      nodes: {
        node_a: { id: 'node_a', type: 'frame', name: 'Card', parentId: 'page_1' },
        node_b: { id: 'node_b', type: 'group', name: 'Icon', parentId: 'node_a' },
      },
    });
    const nodes = result.nodes as Record<string, Record<string, unknown>>;
    expect(nodes.node_a).toMatchObject({ type: 'frame', childIds: ['node_b'], clipContent: true });
    expect(nodes.node_b).toMatchObject({ type: 'rectangle', width: 100, rotation: 0 });
    expect(nodes.node_b).not.toHaveProperty('childIds');
  });

  it('accepts a file with no layers', () => {
    expect(migrateV1ToV2({ formatVersion: 1 })).toMatchObject({ nodes: {} });
  });
});
