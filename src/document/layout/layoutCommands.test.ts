// Checks align, distribute, and turning Auto Layout on and off, including wrapping loose
// layers in a new Auto Layout frame and guessing its direction and gap.
import { createDocument } from '../createDocument';
import type { DxhDocument } from '../documentModel';
import { createFrame, createRectangle } from '../nodes/createNode';
import type { DxhNode } from '../nodes/nodeTypes';
import { alignChanges, distributeChanges } from './align';
import {
  addAutoLayoutCommand,
  guessAutoLayout,
  removeAutoLayoutCommand,
  wrapInAutoLayoutCommand,
} from './autoLayoutCommands';

function pageWith(build: (pageId: string) => DxhNode[]): DxhDocument {
  const base = createDocument('Test');
  const page = base.pages[0];
  if (!page) throw new Error('no page');
  const nodes = build(page.id);
  const top = nodes.filter((node) => node.parentId === page.id).map((node) => node.id);
  return {
    ...base,
    pages: [{ ...page, childIds: top }],
    nodes: Object.fromEntries(nodes.map((node) => [node.id, node])),
  };
}

function threeInARow(pageId: string) {
  return [
    createRectangle({ parentId: pageId, x: 0, y: 0, width: 20, height: 20 }),
    createRectangle({ parentId: pageId, x: 50, y: 30, width: 40, height: 10 }),
    createRectangle({ parentId: pageId, x: 200, y: 10, width: 20, height: 40 }),
  ];
}

describe('align and distribute', () => {
  it('aligns several layers to the box around them', () => {
    const document = pageWith(threeInARow);
    const ids = Object.keys(document.nodes);
    expect(Object.values(alignChanges(document, ids, 'bottom'))).toEqual([
      { x: 0, y: 30 },
      { x: 50, y: 40 },
    ]);
    const centers = alignChanges(document, ids, 'center-x');
    expect(centers[ids[0] ?? '']).toEqual({ x: 100, y: 0 });
  });

  it('aligns a single layer to its parent frame', () => {
    const document = pageWith((pageId) => {
      const frame = createFrame({ parentId: pageId, x: 100, y: 100, width: 200, height: 100 });
      const inner = createRectangle({ parentId: frame.id, x: 10, y: 10, width: 20, height: 20 });
      return [{ ...frame, childIds: [inner.id] }, inner];
    });
    const inner = Object.values(document.nodes).find((node) => node.type === 'rectangle');
    expect(alignChanges(document, [inner?.id ?? ''], 'right')).toEqual({
      [inner?.id ?? '']: { x: 180, y: 10 },
    });
  });

  it('spaces three or more layers evenly between the outer two', () => {
    const document = pageWith(threeInARow);
    const ids = Object.keys(document.nodes);
    expect(distributeChanges(document, ids, 'horizontal')).toEqual({
      [ids[1] ?? '']: { x: 90, y: 30 },
    });
    expect(distributeChanges(document, ids.slice(0, 2), 'horizontal')).toEqual({});
  });
});

describe('Auto Layout commands', () => {
  it('guesses a row with the average gap', () => {
    const document = pageWith(threeInARow);
    expect(guessAutoLayout(Object.values(document.nodes))).toMatchObject({
      direction: 'horizontal',
      gap: 70,
    });
  });

  it('wraps layers in a hugging frame, keeps their order, and undo restores them', () => {
    const document = pageWith(threeInARow);
    const ids = Object.keys(document.nodes);
    const command = wrapInAutoLayoutCommand([...ids].reverse(), 'node_wrap');
    const after = command.do(document);
    const frame = after.nodes.node_wrap;
    expect(frame).toMatchObject({ type: 'frame', fills: [], width: 220, height: 40, x: 0, y: 0 });
    expect(frame?.type === 'frame' ? frame.childIds : []).toEqual(ids);
    expect(after.nodes[ids[1] ?? '']).toMatchObject({ x: 90, y: 0 });
    expect(command.undo(after)).toEqual(document);
  });

  it('adds Auto Layout to a frame and removes it again, leaving children in place', () => {
    const document = pageWith((pageId) => {
      const frame = createFrame({ parentId: pageId, x: 0, y: 0, width: 300, height: 100 });
      const a = createRectangle({ parentId: frame.id, x: 100, y: 50, width: 20, height: 20 });
      const b = createRectangle({ parentId: frame.id, x: 10, y: 50, width: 20, height: 20 });
      return [{ ...frame, childIds: [a.id, b.id] }, a, b];
    });
    const frame = Object.values(document.nodes).find((node) => node.type === 'frame');
    const id = frame?.id ?? '';
    const added = addAutoLayoutCommand(id).do(document);
    const laid = added.nodes[id];
    expect(laid?.type === 'frame' && laid.autoLayout?.gap).toBe(70);
    const removed = removeAutoLayoutCommand(id).do(added);
    expect(removed.nodes[id]).not.toHaveProperty('autoLayout');
    expect(removed.nodes[id]?.width).toBe(300);
  });
});
