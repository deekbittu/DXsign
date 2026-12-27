// Checks group, ungroup and moving layers: page positions stay the same, groups stay
// fitted to their children, and undo restores the document exactly.
import { pageBounds } from '../geometry/nodeTransform';
import { sampleDesign } from '../../testing/sampleDesign';
import type { DxhDocument } from '../documentModel';
import type { DxhNode } from '../nodes/nodeTypes';
import { deleteNodesCommand } from './deleteNodes';
import {
  groupLayers,
  groupLayersCommand,
  moveLayers,
  moveLayersCommand,
  ungroupLayers,
} from './layerCommands';
import { updateNodesCommand } from './updateNodes';

const GROUP = 'node_group';

function boundsOf(document: DxhDocument, id: string) {
  const node = document.nodes[id];
  if (!node) throw new Error(`missing ${id}`);
  const box = pageBounds(document, node);
  return { x: box.x, y: box.y, width: box.width, height: box.height };
}

function expectSameBox(actual: ReturnType<typeof boundsOf>, expected: typeof actual) {
  expect(actual.x).toBeCloseTo(expected.x);
  expect(actual.y).toBeCloseTo(expected.y);
  expect(actual.width).toBeCloseTo(expected.width);
  expect(actual.height).toBeCloseTo(expected.height);
}

describe('groupLayers', () => {
  it('wraps siblings in a fitted group without moving them, and undo removes it', () => {
    const { document, frame, loose, pageId } = sampleDesign();
    const command = groupLayersCommand([loose.id, frame.id], GROUP);
    const after = command.do(document);
    expect(after.pages[0]?.childIds).toEqual([GROUP]);
    expect(after.nodes[GROUP]).toMatchObject({
      type: 'group',
      parentId: pageId,
      x: 100,
      y: 0,
      width: 580,
      height: 400,
      childIds: [frame.id, loose.id],
    });
    expectSameBox(boundsOf(after, loose.id), boundsOf(document, loose.id));
    expect(command.undo(after)).toEqual(document);
  });

  it('refits the group when a child moves, and removes it when emptied', () => {
    const { document, frame, loose } = sampleDesign();
    const grouped = groupLayers(document, [frame.id, loose.id], GROUP);
    const moved = updateNodesCommand('Move', { [loose.id]: { x: 580, y: 500 } }).do(grouped);
    expect(moved.nodes[GROUP]).toMatchObject({ x: 100, y: 100, width: 660, height: 440 });
    expect(boundsOf(moved, frame.id)).toEqual(boundsOf(document, frame.id));
    const emptied = deleteNodesCommand([frame.id, loose.id]).do(grouped);
    expect(emptied.nodes[GROUP]).toBeUndefined();
    expect(emptied.pages[0]?.childIds).toEqual([]);
  });

  it('scales children when the group is resized', () => {
    const { document, frame, loose } = sampleDesign();
    const grouped = groupLayers(document, [frame.id, loose.id], GROUP);
    const resized = updateNodesCommand('Resize', { [GROUP]: { width: 290, height: 200 } }).do(
      grouped,
    );
    expect(resized.nodes[loose.id]).toMatchObject({ width: 40, height: 20 });
    expect(resized.nodes[GROUP]).toMatchObject({ width: 290, height: 200 });
  });
});

describe('ungroupLayers', () => {
  it('puts children back in place, even from a rotated group', () => {
    const { document, frame, loose } = sampleDesign();
    const grouped = groupLayers(document, [frame.id, loose.id], GROUP);
    const rotated = updateNodesCommand('Rotate', { [GROUP]: { rotation: 30 } }).do(grouped);
    const looseBefore = boundsOf(rotated, loose.id);
    const ungrouped = ungroupLayers(rotated, [GROUP]);
    expect(ungrouped.nodes[GROUP]).toBeUndefined();
    expect(ungrouped.pages[0]?.childIds).toEqual([frame.id, loose.id]);
    expectSameBox(boundsOf(ungrouped, loose.id), looseBefore);
    expect(ungrouped.nodes[loose.id]?.rotation).toBeCloseTo(30);
  });
});

describe('moveLayers', () => {
  it('moves a layer into a frame keeping its place on the page', () => {
    const { document, frame, inner, loose } = sampleDesign();
    const command = moveLayersCommand([loose.id], frame.id, 0);
    const after = command.do(document);
    expect(after.nodes[frame.id]).toMatchObject({ childIds: [loose.id, inner.id] });
    expect(after.nodes[loose.id]).toMatchObject({ parentId: frame.id, x: 500, y: -100 });
    expect(command.undo(after)).toEqual(document);
  });

  it('reorders within a parent and never moves a layer into itself', () => {
    const { document, frame, inner, loose } = sampleDesign();
    const reordered = moveLayers(document, [frame.id], document.pages[0]?.id ?? '', 1);
    expect(reordered.pages[0]?.childIds).toEqual([loose.id, frame.id]);
    expect(reordered.nodes[frame.id]).toBe(document.nodes[frame.id]);
    expect(moveLayers(document, [frame.id], inner.id, 0)).toBe(document);
  });
});

describe('vector layers', () => {
  it('scale their points when resized', () => {
    const { document, pageId } = sampleDesign();
    const vector = {
      ...(document.nodes[Object.keys(document.nodes)[0] ?? ''] as DxhNode),
      id: 'node_vector',
      type: 'vector' as const,
      parentId: pageId,
      x: 0,
      y: 0,
      width: 10,
      height: 10,
      paths: [
        {
          points: [
            { x: 0, y: 0 },
            { x: 10, y: 10 },
          ],
          closed: false,
        },
      ],
      fillRule: 'nonzero' as const,
    };
    const withVector = {
      ...document,
      nodes: { ...document.nodes, node_vector: vector as unknown as DxhNode },
    };
    const resized = updateNodesCommand('Resize', { node_vector: { width: 20 } }).do(withVector);
    const result = resized.nodes.node_vector;
    expect(result?.type === 'vector' ? result.paths[0]?.points[1] : null).toEqual({ x: 20, y: 10 });
  });
});
