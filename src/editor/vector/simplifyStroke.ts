// Turns a freehand pencil stroke into a smooth path with few points: drops points that
// barely change the shape (Ramer–Douglas–Peucker), then adds curve handles that pass
// smoothly through the points that are left (Catmull-Rom curves as cubic Béziers).
import type { Point } from '../../document/geometry/matrix';
import { distanceToSegment } from '../../document/geometry/shapePoints';
import type { VectorPoint } from '../../document/nodes/nodeTypes';

/** Catmull-Rom handles are a sixth of the distance between a point's neighbours. */
const CATMULL_ROM_DIVISOR = 6;
const SMOOTHING = 1 / CATMULL_ROM_DIVISOR;
/** Fewer points than this have nothing to drop. */
const MIN_POINTS_TO_SIMPLIFY = 3;

export function simplifyPoints(points: readonly Point[], tolerance: number): Point[] {
  if (points.length < MIN_POINTS_TO_SIMPLIFY) return [...points];
  const first = points[0];
  const last = points.at(-1);
  if (!first || !last) return [...points];
  let farthest = 0;
  let farthestIndex = 0;
  for (let index = 1; index < points.length - 1; index += 1) {
    const point = points[index];
    const distance = point ? distanceToSegment(point, first, last) : 0;
    if (distance > farthest) {
      farthest = distance;
      farthestIndex = index;
    }
  }
  if (farthest <= tolerance) return [first, last];
  const left = simplifyPoints(points.slice(0, farthestIndex + 1), tolerance);
  const right = simplifyPoints(points.slice(farthestIndex), tolerance);
  return [...left.slice(0, -1), ...right];
}

/** Smooth curve through the points, ends without outer handles. */
export function smoothPoints(points: readonly Point[]): VectorPoint[] {
  return points.map((point, index) => {
    const previous = points[index - 1];
    const next = points[index + 1];
    if (!previous || !next) return { x: point.x, y: point.y };
    const dx = (next.x - previous.x) * SMOOTHING;
    const dy = (next.y - previous.y) * SMOOTHING;
    return {
      x: point.x,
      y: point.y,
      handleIn: { x: point.x - dx, y: point.y - dy },
      handleOut: { x: point.x + dx, y: point.y + dy },
    };
  });
}
