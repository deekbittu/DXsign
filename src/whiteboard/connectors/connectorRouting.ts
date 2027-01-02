// Where a connector's ends sit and which way its line runs. An end attached to a layer
// sits in the middle of one side of the layer's box (with "auto", the side facing the
// other end); a free end is a point on the page. The line is straight, an elbow of
// right angles, or a curve that leaves and arrives square to the sides.
import type { DxhDocument } from '../../document/documentModel';
import type { Point } from '../../document/geometry/matrix';
import { pageBounds } from '../../document/geometry/nodeTransform';
import type { Rect } from '../../document/geometry/rect';
import type { VectorPath } from '../../document/nodes/nodeTypes';
import type { ConnectorEnd, ConnectorRoute, ConnectorSide } from '../model/boardTypes';

/** A resolved end: where it is, and the outward direction of its side (null when free). */
export interface Anchor {
  readonly point: Point;
  readonly normal: Point | null;
}

const HALF = 0.5;
const MIN_CURVE_REACH = 40;
type FixedSide = Exclude<ConnectorSide, 'auto'>;

const NORMALS: Readonly<Record<FixedSide, Point>> = {
  top: { x: 0, y: -1 },
  right: { x: 1, y: 0 },
  bottom: { x: 0, y: 1 },
  left: { x: -1, y: 0 },
};

function centerOf(box: Rect): Point {
  return { x: box.x + box.width * HALF, y: box.y + box.height * HALF };
}

function sidePoint(box: Rect, side: FixedSide): Point {
  const center = centerOf(box);
  return {
    top: { x: center.x, y: box.y },
    right: { x: box.x + box.width, y: center.y },
    bottom: { x: center.x, y: box.y + box.height },
    left: { x: box.x, y: center.y },
  }[side];
}

/** The side of `box` that faces `toward`. */
export function facingSide(box: Rect, toward: Point): FixedSide {
  const center = centerOf(box);
  const dx = toward.x - center.x;
  const dy = toward.y - center.y;
  if (Math.abs(dx) * box.height >= Math.abs(dy) * box.width) return dx >= 0 ? 'right' : 'left';
  return dy >= 0 ? 'bottom' : 'top';
}

/** The page box of an attached end's layer, or null for a free end or a missing layer. */
export function endBox(document: DxhDocument, end: ConnectorEnd): Rect | null {
  if (!('nodeId' in end)) return null;
  const node = document.nodes[end.nodeId];
  return node ? pageBounds(document, node) : null;
}

/** Roughly where an end is, used to decide which side the other end faces. */
function roughPoint(document: DxhDocument, end: ConnectorEnd): Point {
  if (!('nodeId' in end)) return end;
  const box = endBox(document, end);
  return box ? centerOf(box) : { x: 0, y: 0 };
}

export function resolveEnd(document: DxhDocument, end: ConnectorEnd, other: ConnectorEnd): Anchor {
  const box = endBox(document, end);
  if (!('nodeId' in end) || !box)
    return { point: 'nodeId' in end ? { x: 0, y: 0 } : end, normal: null };
  const side = end.side === 'auto' ? facingSide(box, roughPoint(document, other)) : end.side;
  return { point: sidePoint(box, side), normal: NORMALS[side] };
}

/** A free end's direction: straight toward the other end, along its longer axis. */
function normalOrToward(anchor: Anchor, other: Anchor): Point {
  if (anchor.normal) return anchor.normal;
  const dx = other.point.x - anchor.point.x;
  const dy = other.point.y - anchor.point.y;
  return Math.abs(dx) >= Math.abs(dy)
    ? { x: Math.sign(dx) || 1, y: 0 }
    : { x: 0, y: Math.sign(dy) || 1 };
}

function elbowPoints(start: Anchor, end: Anchor): Point[] {
  const a = start.point;
  const b = end.point;
  const direction = normalOrToward(start, end);
  if (direction.x !== 0) {
    const middleX = (a.x + b.x) * HALF;
    return [a, { x: middleX, y: a.y }, { x: middleX, y: b.y }, b];
  }
  const middleY = (a.y + b.y) * HALF;
  return [a, { x: a.x, y: middleY }, { x: b.x, y: middleY }, b];
}

function curvePath(start: Anchor, end: Anchor): VectorPath {
  const a = start.point;
  const b = end.point;
  const reach = Math.max(MIN_CURVE_REACH, Math.hypot(b.x - a.x, b.y - a.y) * HALF);
  const out = normalOrToward(start, end);
  const back = normalOrToward(end, start);
  return {
    closed: false,
    points: [
      { ...a, handleOut: { x: a.x + out.x * reach, y: a.y + out.y * reach } },
      { ...b, handleIn: { x: b.x + back.x * reach, y: b.y + back.y * reach } },
    ],
  };
}

/** The connector's line in page coordinates. */
export function routePath(start: Anchor, end: Anchor, route: ConnectorRoute): VectorPath {
  if (route === 'curved') return curvePath(start, end);
  const points = route === 'elbow' ? elbowPoints(start, end) : [start.point, end.point];
  const unique = points.filter(
    (point, index) =>
      index === 0 || point.x !== points[index - 1]?.x || point.y !== points[index - 1]?.y,
  );
  return { closed: false, points: unique.map(({ x, y }) => ({ x, y })) };
}
