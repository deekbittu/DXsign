// Checks the compare change list: each kind of change, matching by name path when IDs
// differ, and the speed target for a 1,000-layer frame.
import type { DxhDocument } from '../../document/documentModel';
import { createRectangle } from '../../document/nodes/createNode';
import type { FrameNode } from '../../document/nodes/nodeTypes';
import { sampleDesign } from '../../testing/sampleDesign';
import { changeList, matchingFrameId } from './changeList';

const MANY_LAYERS = 1000;
const TARGET_MS = 500;

function edit(document: DxhDocument, id: string, change: Record<string, unknown>): DxhDocument {
  const node = document.nodes[id];
  if (!node) throw new Error(`No layer ${id}`);
  return { ...document, nodes: { ...document.nodes, [id]: { ...node, ...change } } };
}

describe('changeList', () => {
  it('lists moved, resized, restyled, added and removed layers', () => {
    const { document, frame, inner } = sampleDesign();
    let after = edit(document, inner.id, { x: 30, width: 80, opacity: 0.5 });
    const added = {
      ...createRectangle({ parentId: frame.id, x: 0, y: 0, width: 10, height: 10 }),
      name: 'Badge',
    };
    const frameAfter = after.nodes[frame.id] as FrameNode;
    after = {
      ...after,
      nodes: {
        ...after.nodes,
        [added.id]: added,
        [frame.id]: { ...frameAfter, childIds: [added.id] },
      },
    };
    const changes = changeList(document, frame.id, after, frame.id);
    expect(changes).toEqual([
      { id: added.id, name: added.name, kinds: ['added'] },
      { id: inner.id, name: inner.name, kinds: ['removed'] },
    ]);
    const moved = changeList(
      document,
      frame.id,
      edit(document, inner.id, { x: 30, width: 80 }),
      frame.id,
    );
    expect(moved).toEqual([{ id: inner.id, name: inner.name, kinds: ['moved', 'resized'] }]);
    const restyled = changeList(
      document,
      frame.id,
      edit(document, inner.id, { opacity: 0.5 }),
      frame.id,
    );
    expect(restyled[0]?.kinds).toEqual(['restyled']);
  });

  it('matches layers by name path when their IDs differ', () => {
    const { document, frame, inner } = sampleDesign();
    const copy = { ...inner, id: 'node_copy', x: 40 };
    const other: DxhDocument = {
      ...document,
      nodes: {
        ...document.nodes,
        node_frame2: { ...frame, id: 'node_frame2', childIds: [copy.id] },
        [copy.id]: { ...copy, parentId: 'node_frame2' },
      },
    };
    expect(matchingFrameId(other, document, frame.id)).toBe(frame.id);
    const changes = changeList(document, frame.id, other, 'node_frame2');
    expect(changes).toEqual([{ id: copy.id, name: copy.name, kinds: ['moved'] }]);
  });

  it('compares a 1,000-layer frame within 500 ms', () => {
    const { document, frame } = sampleDesign();
    const layers = Array.from({ length: MANY_LAYERS }, (_, index) =>
      createRectangle({ parentId: frame.id, x: index, y: 0, width: 10, height: 10 }),
    );
    const before: DxhDocument = {
      ...document,
      nodes: {
        ...document.nodes,
        ...Object.fromEntries(layers.map((layer) => [layer.id, layer])),
        [frame.id]: { ...frame, childIds: layers.map((layer) => layer.id) },
      },
    };
    const after = layers
      .filter((_, index) => index % 2 === 0)
      .reduce((doc, layer) => edit(doc, layer.id, { y: 5 }), before);
    const started = performance.now();
    const changes = changeList(before, frame.id, after, frame.id);
    expect(performance.now() - started).toBeLessThan(TARGET_MS);
    expect(changes).toHaveLength(MANY_LAYERS / 2);
  });
});
