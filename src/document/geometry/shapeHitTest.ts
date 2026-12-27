// Whether a point in a layer's own box lands on the layer's actual shape, so clicking the
// empty corner of an ellipse's box does not select it. A group is picked through its
// children, never through the empty parts of its box.
import type { DxhNode, VectorNode } from '../nodes/nodeTypes';
import { flattenPath } from './vectorGeometry';
import type { Point } from './matrix';
import { distanceToSegment, outlineContainsPoint, polygonPoints, starPoints } from './shapePoints';

const HALF = 0.5;

export function insideBox(node: DxhNode, point: Point, tolerance: number): boolean {
  return (
    point.x >= -tolerance &&
    point.y >= -tolerance &&
    point.x <= node.width + tolerance &&
    point.y <= node.height + tolerance
  );
}

function insideEllipse(node: DxhNode, point: Point, tolerance: number): boolean {
  const radiusX = node.width * HALF + tolerance;
  const radiusY = node.height * HALF + tolerance;
  if (radiusX <= 0 || radiusY <= 0) return false;
  const dx = (point.x - node.width * HALF) / radiusX;
  const dy = (point.y - node.height * HALF) / radiusY;
  return dx * dx + dy * dy <= 1;
}

/** Thickest visible stroke, so a click on a thick line still counts. */
function strokeReach(node: DxhNode): number {
  return node.strokes.reduce((widest, stroke) => Math.max(widest, stroke.weight * HALF), 0);
}

function nearOutline(outline: readonly Point[], closed: boolean, point: Point, reach: number) {
  const count = closed ? outline.length : outline.length - 1;
  for (let index = 0; index < count; index += 1) {
    const start = outline[index];
    const end = outline[(index + 1) % outline.length];
    if (start && end && distanceToSegment(point, start, end) <= reach) return true;
  }
  return false;
}

/** Inside a closed path's fill, or within reach of any path's outline. */
function vectorContainsPoint(node: VectorNode, point: Point, reach: number): boolean {
  return node.paths.some((path) => {
    const outline = flattenPath(path);
    if (path.closed && node.fills.length > 0 && outlineContainsPoint(outline, point)) return true;
    return nearOutline(outline, path.closed, point, reach);
  });
}

/** `tolerance` is extra reach in page units, so thin shapes stay easy to click. */
export function shapeContainsPoint(node: DxhNode, point: Point, tolerance: number): boolean {
  if (!insideBox(node, point, tolerance + strokeReach(node))) return false;
  switch (node.type) {
    case 'ellipse':
      return insideEllipse(node, point, tolerance);
    case 'polygon':
      return outlineContainsPoint(polygonPoints(node.width, node.height, node.pointCount), point);
    case 'star':
      return outlineContainsPoint(
        starPoints(node.width, node.height, node.pointCount, node.innerRadius),
        point,
      );
    case 'group':
      return false;
    case 'vector':
      return vectorContainsPoint(node, point, tolerance + strokeReach(node));
    case 'line': {
      const middle = node.height * HALF;
      const distance = distanceToSegment(point, { x: 0, y: middle }, { x: node.width, y: middle });
      return distance <= tolerance + strokeReach(node);
    }
    default:
      return true;
  }
}
