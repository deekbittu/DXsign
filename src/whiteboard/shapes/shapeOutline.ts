// The layer that draws a board shape's outline, and the box its text fits in. A diamond
// is a four-point polygon and a triangle a three-point one; the speech bubble is a vector
// whose points are rebuilt for each size.
import {
  createEllipse,
  createPolygon,
  createRectangle,
  solidPaint,
  solidStroke,
  type NodePlacement,
} from '../../document/nodes/createNode';
import type { DxhNode, VectorNode } from '../../document/nodes/nodeTypes';
import type { Rect } from '../../document/geometry/rect';
import { defaultBaseFields } from '../../document/nodes/createNode';
import { createId } from '../../document/createId';
import type { BoardShapeKind } from '../model/boardTypes';

const OUTLINE_COLOR = '#1f1f1f';
const OUTLINE_WEIGHT = 2;
const ROUNDED_RADIUS = 16;
const TEXT_MARGIN = 12;
const DIAMOND_POINTS = 4;
const TRIANGLE_POINTS = 3;
/** The bubble's body takes the top 80 % of its box; the tail fills the rest. */
const BUBBLE_BODY = 0.8;
const TAIL_START = 0.25;
const TAIL_TIP = 0.15;
const TAIL_END = 0.4;
/** Share of the box kept clear around the text, per side, for round and pointed shapes. */
const INSET_SHARE: Readonly<Partial<Record<BoardShapeKind, number>>> = {
  ellipse: 0.15,
  diamond: 0.25,
};
const TRIANGLE_TEXT = { left: 0.25, top: 0.45, bottom: 0.92 } as const;

/** The bubble outline in a box of this size: a body with a tail at the bottom left. */
export function bubblePaths(width: number, height: number): VectorNode['paths'] {
  const body = height * BUBBLE_BODY;
  const corners = [
    [0, 0],
    [width, 0],
    [width, body],
    [width * TAIL_END, body],
    [width * TAIL_TIP, height],
    [width * TAIL_START, body],
    [0, body],
  ];
  return [{ closed: true, points: corners.map(([x = 0, y = 0]) => ({ x, y })) }];
}

function bubble(placement: NodePlacement): VectorNode {
  return {
    id: createId('node'),
    name: 'Bubble',
    ...placement,
    ...defaultBaseFields(null),
    type: 'vector',
    paths: bubblePaths(placement.width, placement.height),
    fillRule: 'nonzero',
  };
}

function bareOutline(kind: BoardShapeKind, placement: NodePlacement): DxhNode {
  switch (kind) {
    case 'rectangle':
      return createRectangle(placement);
    case 'rounded':
      return { ...createRectangle(placement), cornerRadius: ROUNDED_RADIUS };
    case 'ellipse':
      return createEllipse(placement);
    case 'diamond':
      return { ...createPolygon(placement), pointCount: DIAMOND_POINTS };
    case 'triangle':
      return { ...createPolygon(placement), pointCount: TRIANGLE_POINTS };
    case 'bubble':
      return bubble(placement);
  }
}

/** A new outline layer filling `placement`, in `color` with a dark border. */
export function createOutline(kind: BoardShapeKind, placement: NodePlacement, color: string) {
  return {
    ...bareOutline(kind, placement),
    fills: [solidPaint(color)],
    strokes: [solidStroke(OUTLINE_COLOR, OUTLINE_WEIGHT)],
  };
}

/** Where the text goes inside a shape of this size, in the shape's own box. */
export function textBoxFor(kind: BoardShapeKind, width: number, height: number): Rect {
  if (kind === 'triangle') {
    const x = width * TRIANGLE_TEXT.left;
    const y = height * TRIANGLE_TEXT.top;
    return { x, y, width: width - x * 2, height: height * TRIANGLE_TEXT.bottom - y };
  }
  const bodyHeight = kind === 'bubble' ? height * BUBBLE_BODY : height;
  const share = INSET_SHARE[kind];
  const insetX = share === undefined ? TEXT_MARGIN : width * share;
  const insetY = share === undefined ? TEXT_MARGIN : bodyHeight * share;
  return {
    x: insetX,
    y: insetY,
    width: Math.max(1, width - insetX * 2),
    height: Math.max(1, bodyHeight - insetY * 2),
  };
}
