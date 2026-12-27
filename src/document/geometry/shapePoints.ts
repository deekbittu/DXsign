// Corner points of polygons and stars in the layer's own box. Both start at the top center
// and go clockwise, and are stretched to fill the box, so a wide box gives a wide shape.
import type { Point } from './matrix';

const HALF = 0.5;
const FULL_TURN = Math.PI * 2;
/** Start at the top instead of the right (angles go clockwise because y points down). */
const START_ANGLE = -Math.PI / 2;

function pointOnBox(width: number, height: number, angle: number, scale: number): Point {
  return {
    x: width * HALF * (1 + scale * Math.cos(angle)),
    y: height * HALF * (1 + scale * Math.sin(angle)),
  };
}

export function polygonPoints(width: number, height: number, pointCount: number): Point[] {
  const points: Point[] = [];
  for (let index = 0; index < pointCount; index += 1) {
    points.push(pointOnBox(width, height, START_ANGLE + (index * FULL_TURN) / pointCount, 1));
  }
  return points;
}

/** Outer and inner points alternate; `innerRadius` is a share of the outer radius. */
export function starPoints(
  width: number,
  height: number,
  pointCount: number,
  innerRadius: number,
): Point[] {
  const points: Point[] = [];
  const step = FULL_TURN / (pointCount * 2);
  for (let index = 0; index < pointCount * 2; index += 1) {
    const scale = index % 2 === 0 ? 1 : innerRadius;
    points.push(pointOnBox(width, height, START_ANGLE + index * step, scale));
  }
  return points;
}

/** Whether a point (in the box's coordinates) is inside a closed outline. */
export function outlineContainsPoint(outline: readonly Point[], point: Point): boolean {
  let inside = false;
  for (let index = 0, previous = outline.length - 1; index < outline.length; index += 1) {
    const current = outline[index];
    const before = outline[previous];
    previous = index;
    if (!current || !before) continue;
    const crosses = current.y > point.y !== before.y > point.y;
    if (!crosses) continue;
    const crossingX =
      ((before.x - current.x) * (point.y - current.y)) / (before.y - current.y) + current.x;
    if (point.x < crossingX) inside = !inside;
  }
  return inside;
}

/** Distance from a point to the segment between two others. */
export function distanceToSegment(point: Point, start: Point, end: Point): number {
  const dx = end.x - start.x;
  const dy = end.y - start.y;
  const lengthSquared = dx * dx + dy * dy;
  const along =
    lengthSquared === 0
      ? 0
      : Math.max(
          0,
          Math.min(1, ((point.x - start.x) * dx + (point.y - start.y) * dy) / lengthSquared),
        );
  return Math.hypot(point.x - (start.x + along * dx), point.y - (start.y + along * dy));
}
