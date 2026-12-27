// Pure helpers for point editing: find the point or handle under the pointer, and move or
// delete points. Positions are in the layer's own box; callers convert page points first.
import type { Point } from '../../document/geometry/matrix';
import type { VectorPath, VectorPoint } from '../../document/nodes/nodeTypes';
import type { PointRef } from './pointEditState';

export type HandleSide = 'handleIn' | 'handleOut';

export type PointHit =
  | { readonly kind: 'point'; readonly ref: PointRef }
  | { readonly kind: 'handle'; readonly ref: PointRef; readonly side: HandleSide };

/** A path keeps at least this many points; deleting more would leave nothing to draw. */
const MIN_PATH_POINTS = 2;

function updatePoint(
  paths: readonly VectorPath[],
  ref: PointRef,
  update: (point: VectorPoint) => VectorPoint,
): VectorPath[] {
  return paths.map((path, pathIndex) =>
    pathIndex !== ref.path
      ? path
      : {
          ...path,
          points: path.points.map((point, index) => (index === ref.point ? update(point) : point)),
        },
  );
}

const shift = (point: Point | undefined, dx: number, dy: number) =>
  point && { x: point.x + dx, y: point.y + dy };

/** Moves a point to `to`, taking its handles along. */
export function movePoint(paths: readonly VectorPath[], ref: PointRef, to: Point): VectorPath[] {
  return updatePoint(paths, ref, (point) => {
    const dx = to.x - point.x;
    const dy = to.y - point.y;
    const moved: VectorPoint = { x: to.x, y: to.y };
    const handleIn = shift(point.handleIn, dx, dy);
    const handleOut = shift(point.handleOut, dx, dy);
    return { ...moved, ...(handleIn && { handleIn }), ...(handleOut && { handleOut }) };
  });
}

/** Moves one handle; the opposite handle mirrors it so the curve stays smooth. */
export function moveHandle(
  paths: readonly VectorPath[],
  ref: PointRef,
  side: HandleSide,
  to: Point,
): VectorPath[] {
  const other: HandleSide = side === 'handleIn' ? 'handleOut' : 'handleIn';
  return updatePoint(paths, ref, (point) => ({
    ...point,
    [side]: to,
    [other]: { x: 2 * point.x - to.x, y: 2 * point.y - to.y },
  }));
}

/** Removes a point, unless its path would be left with fewer than two. */
export function deletePoint(paths: readonly VectorPath[], ref: PointRef): VectorPath[] | null {
  const path = paths[ref.path];
  if (!path || path.points.length <= MIN_PATH_POINTS) return null;
  return updatePointsOf(
    paths,
    ref.path,
    path.points.filter((_, index) => index !== ref.point),
  );
}

function updatePointsOf(paths: readonly VectorPath[], pathIndex: number, points: VectorPoint[]) {
  return paths.map((path, index) => (index === pathIndex ? { ...path, points } : path));
}

/**
 * The point or handle nearest `target` within `tolerance`. Handles of the selected point
 * are checked first, since they sit on top in the overlay.
 */
export function hitPoint(
  paths: readonly VectorPath[],
  selected: PointRef | null,
  target: Point,
  tolerance: number,
): PointHit | null {
  const near = (point: Point | undefined) =>
    point !== undefined && Math.hypot(point.x - target.x, point.y - target.y) <= tolerance;
  const current = selected && paths[selected.path]?.points[selected.point];
  if (selected && current) {
    for (const side of ['handleIn', 'handleOut'] as const) {
      if (near(current[side])) return { kind: 'handle', ref: selected, side };
    }
  }
  for (const [pathIndex, path] of paths.entries()) {
    const index = path.points.findIndex((point) => near(point));
    if (index >= 0) return { kind: 'point', ref: { path: pathIndex, point: index } };
  }
  return null;
}
