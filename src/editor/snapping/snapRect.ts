// Smart guides: moves a box by the smallest amount that lines one of its edges or its
// center up with an edge or center of another layer, and returns the guide lines to draw.
import type { Rect } from '../../document/geometry/rect';
import type { EdgeKey, SnapEdges, SnapGuide, SnapTargets } from './snapTypes';

/** How close (in screen pixels) an edge must be before it snaps. */
export const SNAP_DISTANCE_PX = 5;
const HALF = 0.5;

type Axis = 'x' | 'y';

function edgeValue(rect: Rect, axis: Axis, edge: EdgeKey): number {
  const start = axis === 'x' ? rect.x : rect.y;
  const size = axis === 'x' ? rect.width : rect.height;
  if (edge === 'min') return start;
  return edge === 'mid' ? start + size * HALF : start + size;
}

function span(rect: Rect, axis: Axis): [number, number] {
  return axis === 'x' ? [rect.y, rect.y + rect.height] : [rect.x, rect.x + rect.width];
}

interface AxisSnap {
  readonly delta: number;
  readonly position: number;
}

function findAxisSnap(
  moving: Rect,
  targets: SnapTargets,
  axis: Axis,
  edges: readonly EdgeKey[],
  threshold: number,
): AxisSnap | null {
  let best: AxisSnap | null = null;
  for (const target of targets.rects) {
    for (const targetEdge of ['min', 'mid', 'max'] as const) {
      const position = edgeValue(target, axis, targetEdge);
      for (const edge of edges) {
        const delta = position - edgeValue(moving, axis, edge);
        if (Math.abs(delta) <= threshold && (!best || Math.abs(delta) < Math.abs(best.delta))) {
          best = { delta, position };
        }
      }
    }
  }
  return best;
}

function guideFor(snapped: Rect, targets: SnapTargets, axis: Axis, position: number): SnapGuide {
  const EPSILON = 0.001;
  let [from, to] = span(snapped, axis);
  for (const target of targets.rects) {
    const touches = (['min', 'mid', 'max'] as const).some(
      (edge) => Math.abs(edgeValue(target, axis, edge) - position) < EPSILON,
    );
    if (!touches) continue;
    const [targetFrom, targetTo] = span(target, axis);
    from = Math.min(from, targetFrom);
    to = Math.max(to, targetTo);
  }
  return { axis, position, from, to };
}

export interface SnapResult {
  readonly deltaX: number;
  readonly deltaY: number;
  readonly guides: readonly SnapGuide[];
}

/** `threshold` is in page units: SNAP_DISTANCE_PX divided by the zoom. */
export function snapRect(
  moving: Rect,
  targets: SnapTargets,
  edges: SnapEdges,
  threshold: number,
): SnapResult {
  const snapX = findAxisSnap(moving, targets, 'x', edges.x, threshold);
  const snapY = findAxisSnap(moving, targets, 'y', edges.y, threshold);
  const deltaX = snapX?.delta ?? 0;
  const deltaY = snapY?.delta ?? 0;
  const snapped = { ...moving, x: moving.x + deltaX, y: moving.y + deltaY };
  const guides: SnapGuide[] = [];
  if (snapX) guides.push(guideFor(snapped, targets, 'x', snapX.position));
  if (snapY) guides.push(guideFor(snapped, targets, 'y', snapY.position));
  return { deltaX, deltaY, guides };
}
