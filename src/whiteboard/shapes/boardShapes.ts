// Board shapes with text: building a new one, fitting its outline and text after every
// change (inside settleDocument), and switching its outline to another kind.
import type { DxhDocument } from '../../document/documentModel';
import { createId } from '../../document/createId';
import {
  createFrame,
  createText,
  solidPaint,
  type NodePlacement,
} from '../../document/nodes/createNode';
import type { DxhNode, FrameNode, NodeId, TextNode } from '../../document/nodes/nodeTypes';
import { measureText } from '../../document/nodes/textFit';
import { mainColor } from '../../document/nodes/paintDefaults';
import { messages } from '../../ui/messages';
import type { BoardShapeKind } from '../model/boardTypes';
import { fittedFontSize, textHolderOf } from '../model/textHolders';
import { bubblePaths, createOutline, textBoxFor } from './shapeOutline';

export const BOARD_SHAPE_SIZE = 160;
export const DEFAULT_SHAPE_FILL = '#ffffff';
const TEXT_COLOR = '#1f1f1f';
const LARGEST_FONT_SIZE = 24;
const SMALLEST_FONT_SIZE = 8;
const FONT_SIZE_STEP = 4;
const SHAPE_FONT_SIZES: readonly number[] = Array.from(
  { length: (LARGEST_FONT_SIZE - SMALLEST_FONT_SIZE) / FONT_SIZE_STEP + 1 },
  (_, index) => LARGEST_FONT_SIZE - index * FONT_SIZE_STEP,
);

/** The shape's frame (no look of its own), its outline, then its text. */
export function createBoardShapeNodes(
  placement: NodePlacement,
  kind: BoardShapeKind,
  color: string = DEFAULT_SHAPE_FILL,
): DxhNode[] {
  const frameId = createId('node');
  const frame: FrameNode = {
    ...createFrame(placement, messages.whiteboard.shapeNames[kind]),
    id: frameId,
    fills: [],
    clipContent: false,
    boardShape: { shape: kind },
  };
  const box = { parentId: frameId, x: 0, y: 0, width: placement.width, height: placement.height };
  const text: TextNode = {
    ...createText({ ...box, width: 1, height: 1 }, 'fixed'),
    fills: [solidPaint(TEXT_COLOR)],
    textAlign: 'center',
    verticalAlign: 'middle',
  };
  return [frame, createOutline(kind, box, color), text];
}

function placedOutline(shape: FrameNode, outline: DxhNode): DxhNode {
  const box = { x: 0, y: 0, width: shape.width, height: shape.height, rotation: 0 };
  if (outline.type !== 'vector') return { ...outline, ...box };
  return { ...outline, ...box, paths: bubblePaths(shape.width, shape.height) };
}

function placedText(shape: FrameNode, text: TextNode): TextNode {
  const kind = shape.boardShape?.shape ?? 'rectangle';
  const placed = {
    ...text,
    ...textBoxFor(kind, shape.width, shape.height),
    sizing: 'fixed' as const,
  };
  return { ...placed, fontSize: fittedFontSize(placed, SHAPE_FONT_SIZES, measureText) };
}

function sameFit(first: DxhNode, second: DxhNode): boolean {
  const sameBox =
    first.x === second.x &&
    first.y === second.y &&
    first.width === second.width &&
    first.height === second.height;
  const sameSize =
    first.type !== 'text' || second.type !== 'text' || first.fontSize === second.fontSize;
  return sameBox && sameSize;
}

function fittedChildren(document: DxhDocument, shape: FrameNode): DxhNode[] {
  const [outlineId, textId] = shape.childIds;
  const outline = document.nodes[outlineId ?? ''];
  const text = document.nodes[textId ?? ''];
  const placed = [
    outline ? placedOutline(shape, outline) : null,
    text?.type === 'text' ? placedText(shape, text) : null,
  ];
  return placed.filter((node): node is DxhNode => {
    if (!node) return false;
    const current = document.nodes[node.id];
    return current !== undefined && !sameFit(node, current);
  });
}

/** Fits the outline and text of every board shape that `ids` touch. */
export function settleBoardShapes(document: DxhDocument, ids: readonly NodeId[]): DxhDocument {
  const shapes = new Map<NodeId, FrameNode>();
  for (const id of ids) {
    const holder = textHolderOf(document, document.nodes[id]);
    if (holder?.boardShape) shapes.set(holder.id, holder);
  }
  const updates: Record<NodeId, DxhNode> = {};
  for (const shape of shapes.values()) {
    for (const child of fittedChildren(document, shape)) updates[child.id] = child;
  }
  if (Object.keys(updates).length === 0) return document;
  return { ...document, nodes: { ...document.nodes, ...updates } };
}

/** The outline layer of a board shape. */
export function outlineOf(document: DxhDocument, shape: FrameNode): DxhNode | null {
  return document.nodes[shape.childIds[0] ?? ''] ?? null;
}

/** The document with `shape` switched to `kind`, keeping its color, border and text. */
export function withShapeKind(
  document: DxhDocument,
  shape: FrameNode,
  kind: BoardShapeKind,
): DxhDocument {
  const outline = outlineOf(document, shape);
  if (!outline || shape.boardShape?.shape === kind) return document;
  const fill = outline.fills[0];
  const box = { parentId: shape.id, x: 0, y: 0, width: shape.width, height: shape.height };
  const next = {
    ...createOutline(kind, box, fill ? mainColor(fill) : DEFAULT_SHAPE_FILL),
    id: outline.id,
    strokes: outline.strokes,
  };
  const frame = { ...shape, boardShape: { shape: kind }, name: renamed(shape, kind) };
  return { ...document, nodes: { ...document.nodes, [shape.id]: frame, [outline.id]: next } };
}

function renamed(shape: FrameNode, kind: BoardShapeKind): string {
  const names = messages.whiteboard.shapeNames;
  const current = shape.boardShape?.shape;
  return current !== undefined && shape.name === names[current] ? names[kind] : shape.name;
}
