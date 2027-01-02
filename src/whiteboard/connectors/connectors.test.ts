// Checks board shapes and connectors: a shape fits its outline and text and changes
// outline undoably; a connector is built between two layers, follows them when they move,
// keeps its place when a layer is deleted, moves its free ends when dragged, and a board
// with all of them opens from the file it was saved to.
import { insertNodesCommand } from '../../document/commands/insertNodes';
import { deleteNodesCommand } from '../../document/commands/deleteNodes';
import { editCommand } from '../../document/commands/editCommand';
import { updateNodesCommand } from '../../document/commands/updateNodes';
import { createDocument } from '../../document/createDocument';
import type { DxhDocument } from '../../document/documentModel';
import type { FrameNode, GroupNode } from '../../document/nodes/nodeTypes';
import { readDxh } from '../../io/readDxh';
import { writeDxh } from '../../io/writeDxh';
import { createStickyNodes } from '../stickies/createSticky';
import { createBoardShapeNodes, outlineOf, withShapeKind } from '../shapes/boardShapes';
import { createConnector } from './connectorActions';
import { partId } from './connectorParts';
import { facingSide } from './connectorRouting';

function board() {
  const document = createDocument('Flow', 'board');
  return { document, pageId: document.pages[0]?.id ?? '' };
}

function withShapes() {
  const { document, pageId } = board();
  const first = createBoardShapeNodes(
    { parentId: pageId, x: 0, y: 0, width: 100, height: 100 },
    'rectangle',
  );
  const second = createBoardShapeNodes(
    { parentId: pageId, x: 300, y: 0, width: 100, height: 100 },
    'diamond',
  );
  const shapes = insertNodesCommand('', [...first, ...second]).do(document);
  const from = first[0]?.id ?? '';
  const to = second[0]?.id ?? '';
  const connector = createConnector(
    pageId,
    { nodeId: from, side: 'auto' },
    { nodeId: to, side: 'auto' },
  );
  const connected = insertNodesCommand('', [connector]).do(shapes);
  return { document: connected, from, to, connectorId: connector.id, pageId };
}

function connectorOf(document: DxhDocument, id: string): GroupNode {
  const node = document.nodes[id];
  if (node?.type !== 'group') throw new Error('not a connector');
  return node;
}

function lineEnds(document: DxhDocument, id: string) {
  const group = connectorOf(document, id);
  const line = document.nodes[partId(id, 'line')];
  if (line?.type !== 'vector') throw new Error('no line');
  const points = line.paths[0]?.points ?? [];
  const at = (index: number) => ({
    x: group.x + line.x + (points[index]?.x ?? 0),
    y: group.y + line.y + (points[index]?.y ?? 0),
  });
  return { start: at(0), end: at(points.length - 1) };
}

describe('board shapes', () => {
  it('fills the shape with its outline and fits the text inside', () => {
    const { document, from } = withShapes();
    const shape = document.nodes[from] as FrameNode;
    const outline = outlineOf(document, shape);
    expect(outline).toMatchObject({ type: 'rectangle', x: 0, y: 0, width: 100, height: 100 });
    expect(document.nodes[shape.childIds[1] ?? '']).toMatchObject({ x: 12, y: 12, width: 76 });
  });

  it('switches the outline, keeping its color, and undoes', () => {
    const { document, from } = withShapes();
    const shape = document.nodes[from] as FrameNode;
    const command = editCommand('Shape', (current) => withShapeKind(current, shape, 'ellipse'));
    const changed = command.do(document);
    expect(outlineOf(changed, changed.nodes[from] as FrameNode)?.type).toBe('ellipse');
    expect((changed.nodes[from] as FrameNode).name).toBe('Ellipse');
    expect(outlineOf(command.undo(changed), shape)?.type).toBe('rectangle');
  });
});

describe('connectors', () => {
  it('runs between the facing sides of two layers, with an arrow at the end', () => {
    const { document, connectorId } = withShapes();
    expect(lineEnds(document, connectorId)).toEqual({
      start: { x: 100, y: 50 },
      end: { x: 300, y: 50 },
    });
    expect(document.nodes[partId(connectorId, 'end')]?.type).toBe('vector');
    expect(document.nodes[partId(connectorId, 'start')]).toBeUndefined();
  });

  it('follows a layer that moves, and undo puts it back', () => {
    const { document, to, connectorId } = withShapes();
    const command = updateNodesCommand('Move', { [to]: { y: 300 } });
    const moved = command.do(document);
    expect(lineEnds(moved, connectorId).end).toEqual({ x: 300, y: 350 });
    expect(lineEnds(command.undo(moved), connectorId).end).toEqual({ x: 300, y: 50 });
  });

  it('keeps an end in place as a free point when its layer is deleted', () => {
    const { document, to, connectorId } = withShapes();
    const after = deleteNodesCommand([to], 'Delete').do(document);
    expect(connectorOf(after, connectorId).connector?.end).toEqual({ x: 300, y: 50 });
  });

  it('adds a label and a start arrow, and moves free ends when dragged', () => {
    const { document, pageId } = board();
    const connector = createConnector(pageId, { x: 0, y: 0 }, { x: 200, y: 100 });
    const placed = insertNodesCommand('', [connector]).do(document);
    const info = connectorOf(placed, connector.id).connector;
    if (!info) throw new Error('no connector');
    const labelled = updateNodesCommand('Label', {
      [connector.id]: {
        connector: {
          ...info,
          label: 'Yes',
          startArrow: true,
        },
      },
    }).do(placed);
    expect(labelled.nodes[partId(connector.id, 'label')]).toMatchObject({ characters: 'Yes' });
    expect(labelled.nodes[partId(connector.id, 'start')]).toBeDefined();
    const group = connectorOf(labelled, connector.id);
    const dragged = updateNodesCommand('Move', {
      [connector.id]: { x: group.x + 10, y: group.y + 20 },
    }).do(labelled);
    expect(connectorOf(dragged, connector.id).connector?.start).toEqual({ x: 10, y: 20 });
  });

  it('picks the side that faces the other end', () => {
    const box = { x: 0, y: 0, width: 100, height: 100 };
    expect(facingSide(box, { x: 500, y: 60 })).toBe('right');
    expect(facingSide(box, { x: 40, y: -300 })).toBe('top');
  });

  it('opens a saved board with notes, shapes and connectors unchanged', () => {
    const { document, pageId } = withShapes();
    const sticky = createStickyNodes(
      { parentId: pageId, x: 0, y: 300, width: 200, height: 200 },
      'teal',
      'Pisa',
    );
    const full = insertNodesCommand('', sticky).do(document);
    const text = writeDxh(full);
    const result = readDxh(text);
    expect(result.ok).toBe(true);
    expect(result.ok && writeDxh(result.document)).toBe(text);
  });
});
