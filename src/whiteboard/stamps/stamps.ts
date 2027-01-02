// Stamps: small round badges (thumbs up, heart, star, check, question, +1) that people put
// on board elements to react. A stamp is a round frame in the stamp's color with the
// symbol drawn inside in white, and it keeps the name of whoever stamped.
import { createId } from '../../document/createId';
import type { DxhDocument } from '../../document/documentModel';
import {
  createFrame,
  createStar,
  createText,
  defaultBaseFields,
  solidPaint,
  solidStroke,
} from '../../document/nodes/createNode';
import type { DxhNode, FrameNode, VectorNode, VectorPath } from '../../document/nodes/nodeTypes';
import { messages } from '../../ui/messages';
import type { StampKind } from '../model/boardTypes';

export const STAMP_SIZE = 40;
const SYMBOL_COLOR = '#ffffff';
const SYMBOL_WEIGHT = 3;
const TEXT_SIZE = 18;
const TEXT_WEIGHT = 700;
const STAR_POINTS = 5;
const STAR_INNER = 0.45;
/** Symbols are drawn on a 24-unit grid centered in the stamp. */
const GRID = 24;
const SYMBOL_SCALE = 0.6;

export const STAMP_COLORS: Readonly<Record<StampKind, string>> = {
  thumbsUp: '#1c7ed6',
  heart: '#e5484d',
  star: '#f08c00',
  check: '#2f9e44',
  question: '#7048e8',
  plusOne: '#0e9f9a',
};

// Symbol outlines as "x,y" points on the 24-unit grid.
const THUMB = '9,10 13,3 15,4 14.5,9 20,9 21,11 19,20 9,20';
const CUFF = '3,10 7,10 7,20 3,20';
const HEART = '12,20 4,12 3.5,8 6,5 9,5 12,8 15,5 18,5 20.5,8 20,12';
const CHECK = '5,12.5 10,17.5 19,7';

function gridPath(points: string, closed: boolean): VectorPath {
  return {
    closed,
    points: points.split(' ').map((pair) => {
      const [x = '0', y = '0'] = pair.split(',');
      return { x: Number(x), y: Number(y) };
    }),
  };
}

function symbolVector(stampId: string, paths: VectorPath[], filled: boolean): VectorNode {
  const size = STAMP_SIZE * SYMBOL_SCALE;
  const offset = (STAMP_SIZE - size) / 2;
  const scale = size / GRID;
  return {
    id: createId('node'),
    name: 'Symbol',
    parentId: stampId,
    x: offset,
    y: offset,
    width: size,
    height: size,
    ...defaultBaseFields(filled ? SYMBOL_COLOR : null),
    strokes: filled ? [] : [{ ...solidStroke(SYMBOL_COLOR, SYMBOL_WEIGHT), align: 'center' }],
    type: 'vector',
    paths: paths.map((path) => ({
      ...path,
      points: path.points.map((point) => ({ x: point.x * scale, y: point.y * scale })),
    })),
    fillRule: 'nonzero',
  };
}

function symbolText(stampId: string, characters: string): DxhNode {
  const text = createText(
    { parentId: stampId, x: 0, y: 0, width: STAMP_SIZE, height: STAMP_SIZE },
    'fixed',
  );
  return {
    ...text,
    name: 'Symbol',
    characters,
    fontSize: TEXT_SIZE,
    fontWeight: TEXT_WEIGHT,
    textAlign: 'center',
    verticalAlign: 'middle',
    fills: [solidPaint(SYMBOL_COLOR)],
  };
}

function symbolFor(stampId: string, kind: StampKind): DxhNode {
  const inset = (STAMP_SIZE * (1 - SYMBOL_SCALE)) / 2;
  const size = STAMP_SIZE - inset * 2;
  switch (kind) {
    case 'thumbsUp':
      return symbolVector(stampId, [gridPath(THUMB, true), gridPath(CUFF, true)], true);
    case 'heart':
      return symbolVector(stampId, [gridPath(HEART, true)], true);
    case 'check':
      return symbolVector(stampId, [gridPath(CHECK, false)], false);
    case 'star':
      return {
        ...createStar({ parentId: stampId, x: inset, y: inset, width: size, height: size }),
        name: 'Symbol',
        pointCount: STAR_POINTS,
        innerRadius: STAR_INNER,
        fills: [solidPaint(SYMBOL_COLOR)],
      };
    case 'question':
      return symbolText(stampId, '?');
    case 'plusOne':
      return symbolText(stampId, '+1');
  }
}

/** A new stamp centered on `center`: its round frame, then its symbol. */
export function createStampNodes(
  parentId: string,
  center: { x: number; y: number },
  kind: StampKind,
  author: string,
): DxhNode[] {
  const half = STAMP_SIZE / 2;
  const trimmed = author.trim();
  const frame: FrameNode = {
    ...createFrame(
      {
        parentId,
        x: Math.round(center.x - half),
        y: Math.round(center.y - half),
        width: STAMP_SIZE,
        height: STAMP_SIZE,
      },
      messages.whiteboard.stampNames[kind],
    ),
    cornerRadius: half,
    fills: [solidPaint(STAMP_COLORS[kind])],
    stamp: trimmed === '' ? { kind } : { kind, author: trimmed },
  };
  return [frame, symbolFor(frame.id, kind)];
}

/** The document with `stamp` switched to `kind`: new color, symbol and name. */
export function withStampKind(
  document: DxhDocument,
  stamp: FrameNode,
  kind: StampKind,
): DxhDocument {
  if (!stamp.stamp || stamp.stamp.kind === kind) return document;
  const [oldSymbolId] = stamp.childIds;
  const symbol = symbolFor(stamp.id, kind);
  const nodes = Object.fromEntries(
    Object.entries(document.nodes).filter(([id]) => id !== oldSymbolId),
  );
  nodes[symbol.id] = symbol;
  nodes[stamp.id] = {
    ...stamp,
    name: messages.whiteboard.stampNames[kind],
    fills: [solidPaint(STAMP_COLORS[kind])],
    stamp: { ...stamp.stamp, kind },
    childIds: [symbol.id],
  };
  return { ...document, nodes };
}
