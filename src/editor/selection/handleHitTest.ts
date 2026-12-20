// Finds which part of the selection box is under the pointer: a resize handle, the rotate
// zone just outside a corner, or nothing. Distances are in screen pixels.
import { applyToPoint, invert, type Point } from '../../document/geometry/matrix';
import { pageToScreen, type Camera } from '../camera/camera';
import { HANDLE_IDS, handlePosition, type HandleId, type SelectionFrame } from './selectionFrame';

/** How close to a handle's center (screen pixels) counts as on the handle. */
export const HANDLE_HIT_RADIUS_PX = 7;
/** How far outside a corner (screen pixels) the rotate zone reaches. */
export const ROTATE_ZONE_PX = 18;
const CORNERS: readonly HandleId[] = ['nw', 'ne', 'se', 'sw'];

export type FrameHit = { kind: 'resize'; handle: HandleId } | { kind: 'rotate'; handle: HandleId };

function distance(first: Point, second: Point): number {
  return Math.hypot(first.x - second.x, first.y - second.y);
}

function isOutsideFrame(frame: SelectionFrame, page: Point): boolean {
  const local = applyToPoint(invert(frame.matrix), page);
  return local.x < 0 || local.y < 0 || local.x > frame.width || local.y > frame.height;
}

export function hitTestFrame(
  frame: SelectionFrame,
  camera: Camera,
  page: Point,
  screen: Point,
): FrameHit | null {
  for (const handle of HANDLE_IDS) {
    if (
      distance(pageToScreen(camera, handlePosition(frame, handle)), screen) <= HANDLE_HIT_RADIUS_PX
    ) {
      return { kind: 'resize', handle };
    }
  }
  if (!isOutsideFrame(frame, page)) return null;
  for (const handle of CORNERS) {
    if (distance(pageToScreen(camera, handlePosition(frame, handle)), screen) <= ROTATE_ZONE_PX) {
      return { kind: 'rotate', handle };
    }
  }
  return null;
}

const RESIZE_CURSORS = ['ns-resize', 'nesw-resize', 'ew-resize', 'nwse-resize'] as const;
const HANDLE_ANGLES: Readonly<Record<HandleId, number>> = {
  n: 0,
  ne: 45,
  e: 90,
  se: 135,
  s: 180,
  sw: 225,
  w: 270,
  nw: 315,
};
const DEGREES_PER_CURSOR = 45;

/** A resize cursor pointing the right way for the handle on a rotated box. */
export function resizeCursor(handle: HandleId, rotation: number): string {
  const steps = Math.round((HANDLE_ANGLES[handle] + rotation) / DEGREES_PER_CURSOR);
  const index = ((steps % RESIZE_CURSORS.length) + RESIZE_CURSORS.length) % RESIZE_CURSORS.length;
  return RESIZE_CURSORS[index] ?? 'default';
}
