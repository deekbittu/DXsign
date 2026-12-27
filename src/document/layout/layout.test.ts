// Checks constraints, the Auto Layout engine (gap, padding, alignment, wrap, hug, fill) and
// that edits keep layouts settled: resizing, adding, deleting and nesting frames.
import { sampleDesign } from '../../testing/sampleDesign';
import { deleteNodesCommand } from '../commands/deleteNodes';
import { insertNodesCommand } from '../commands/insertNodes';
import { updateNodesCommand } from '../commands/updateNodes';
import type { DxhDocument } from '../documentModel';
import { createFrame, createRectangle } from '../nodes/createNode';
import type { AutoLayout, DxhNode, FrameNode } from '../nodes/nodeTypes';
import { layoutAutoFrame } from './autoLayout';
import { constrainChild } from './constraints';

const ROW: AutoLayout = {
  direction: 'horizontal',
  gap: 10,
  padding: { top: 5, right: 5, bottom: 5, left: 5 },
  wrap: false,
  primaryAlign: 'start',
  counterAlign: 'start',
};

function box(node: DxhNode | undefined) {
  if (!node) throw new Error('missing node');
  return { x: node.x, y: node.y, width: node.width, height: node.height };
}

function rowFrame(layout: AutoLayout, sizes: [number, number][], frameWidth = 300) {
  const frame0 = createFrame({ parentId: 'page', x: 0, y: 0, width: frameWidth, height: 100 });
  const kids = sizes.map(([width, height]) =>
    createRectangle({ parentId: frame0.id, x: 0, y: 0, width, height }),
  );
  const frame: FrameNode = { ...frame0, autoLayout: layout, childIds: kids.map((kid) => kid.id) };
  const nodes = Object.fromEntries([frame, ...kids].map((node) => [node.id, node]));
  return { frame, kids, nodes };
}

describe('constraints', () => {
  const child = createRectangle({ parentId: 'f', x: 10, y: 20, width: 50, height: 40 });
  const before = { width: 200, height: 100 };
  const after = { width: 300, height: 200 };

  it('keeps left/top by default and follows right, both, center and scale', () => {
    expect(box(constrainChild(child, before, after))).toEqual(box(child));
    const right = { ...child, constraints: { horizontal: 'right', vertical: 'bottom' } } as const;
    expect(box(constrainChild(right, before, after))).toEqual({
      x: 110,
      y: 120,
      width: 50,
      height: 40,
    });
    const both = {
      ...child,
      constraints: { horizontal: 'left-right', vertical: 'center' },
    } as const;
    expect(box(constrainChild(both, before, after))).toEqual({
      x: 10,
      y: 70,
      width: 150,
      height: 40,
    });
    const scale = { ...child, constraints: { horizontal: 'scale', vertical: 'scale' } } as const;
    expect(box(constrainChild(scale, before, after))).toEqual({
      x: 15,
      y: 40,
      width: 75,
      height: 80,
    });
  });
});

describe('layoutAutoFrame', () => {
  it('places a row with gap and padding, aligned across', () => {
    const { frame, kids, nodes } = rowFrame({ ...ROW, counterAlign: 'center' }, [
      [40, 20],
      [60, 40],
    ]);
    const result = layoutAutoFrame(frame, { ...ROW, counterAlign: 'center' }, nodes);
    expect(result.boxes.get(kids[0]?.id ?? '')).toEqual({ x: 5, y: 40, width: 40, height: 20 });
    expect(result.boxes.get(kids[1]?.id ?? '')).toEqual({ x: 55, y: 30, width: 60, height: 40 });
  });

  it('hugs content and shares free space between fill children', () => {
    const hug = rowFrame(ROW, [
      [40, 20],
      [60, 40],
    ]);
    const hugFrame = {
      ...hug.frame,
      layoutSizing: { horizontal: 'hug', vertical: 'hug' },
    } as const;
    const hugged = layoutAutoFrame(hugFrame, ROW, hug.nodes);
    expect([hugged.width, hugged.height]).toEqual([120, 50]);
    const fill = rowFrame(ROW, [
      [40, 20],
      [60, 40],
    ]);
    const filler = fill.kids[1];
    if (!filler) throw new Error('missing');
    fill.nodes[filler.id] = { ...filler, layoutSizing: { horizontal: 'fill', vertical: 'fill' } };
    const filled = layoutAutoFrame(fill.frame, ROW, fill.nodes);
    expect(filled.boxes.get(filler.id)).toEqual({ x: 55, y: 5, width: 240, height: 90 });
  });

  it('spreads children with space-between and wraps rows that do not fit', () => {
    const spread = rowFrame({ ...ROW, primaryAlign: 'space-between' }, [
      [40, 20],
      [40, 20],
    ]);
    const spaced = layoutAutoFrame(
      spread.frame,
      { ...ROW, primaryAlign: 'space-between' },
      spread.nodes,
    );
    expect(spaced.boxes.get(spread.kids[1]?.id ?? '')?.x).toBe(255);
    const wrapping = { ...ROW, wrap: true };
    const wrap = rowFrame(
      wrapping,
      [
        [100, 20],
        [100, 30],
        [100, 20],
      ],
      230,
    );
    const wrapped = layoutAutoFrame(wrap.frame, wrapping, wrap.nodes);
    expect(box(wrapped.boxes.get(wrap.kids[2]?.id ?? '') as DxhNode)).toEqual({
      x: 5,
      y: 45,
      width: 100,
      height: 20,
    });
  });
});

describe('settled edits', () => {
  function withAutoFrame(): { document: DxhDocument; frameId: string; innerId: string } {
    const { document, frame, inner } = sampleDesign();
    const sized = {
      ...frame,
      autoLayout: ROW,
      layoutSizing: { horizontal: 'hug', vertical: 'hug' },
    } as const;
    const command = updateNodesCommand('setup', { [frame.id]: sized });
    return { document: command.do(document), frameId: frame.id, innerId: inner.id };
  }

  it('turning on Auto Layout places and hugs children; adding and deleting relayouts', () => {
    const { document, frameId, innerId } = withAutoFrame();
    expect(box(document.nodes[frameId])).toMatchObject({ width: 60, height: 60 });
    expect(box(document.nodes[innerId])).toMatchObject({ x: 5, y: 5 });
    const added = createRectangle({ parentId: frameId, x: 0, y: 0, width: 30, height: 30 });
    const insert = insertNodesCommand('add', [added]);
    const grown = insert.do(document);
    expect(box(grown.nodes[added.id])).toMatchObject({ x: 65, y: 5 });
    expect(grown.nodes[frameId]?.width).toBe(100);
    expect(insert.undo(grown).nodes[frameId]).toBe(document.nodes[frameId]);
    const removed = deleteNodesCommand([added.id]).do(grown);
    expect(removed.nodes[frameId]?.width).toBe(60);
  });

  it('a resized child grows its hug frame, and a typed size makes hug fixed', () => {
    const { document, frameId, innerId } = withAutoFrame();
    const wider = updateNodesCommand('w', { [innerId]: { width: 90 } }).do(document);
    expect(wider.nodes[frameId]?.width).toBe(100);
    const typed = updateNodesCommand('w', { [frameId]: { width: 300 } }).do(document);
    expect(typed.nodes[frameId]).toMatchObject({
      width: 300,
      layoutSizing: { horizontal: 'fixed', vertical: 'hug' },
    });
  });

  it('resizing a plain frame moves children by their constraints', () => {
    const { document, frame, inner } = sampleDesign();
    const pinned = updateNodesCommand('c', {
      [inner.id]: { constraints: { horizontal: 'right', vertical: 'top' } },
    }).do(document);
    const resized = updateNodesCommand('r', { [frame.id]: { width: 500 } }).do(pinned);
    expect(resized.nodes[inner.id]?.x).toBe(110);
  });
});
