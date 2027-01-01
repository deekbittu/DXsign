// Wheel and drag scrolling in the presentation. Both scroll the nearest frame under the
// pointer that has room to scroll; a drag that moves further than a few pixels scrolls
// instead of clicking.
import type { Point } from '../../document/geometry/matrix';
import type { PlayerContext } from './playerEvents';
import { hitTestPlayer } from './playerHitTest';
import { usePlayerStore } from './playerStore';
import { clampScroll, scrollableAt } from './scrolling';

/** How far the pointer moves, in CSS pixels, before a press becomes a drag. */
export const DRAG_SCROLL_PX = 4;

export interface ScrollDrag {
  readonly frameId: string;
  readonly start: Point;
  readonly startOffset: Point;
  isDragging: boolean;
}

function currentOffset(frameId: string): Point {
  return usePlayerStore.getState().session?.scroll[frameId] ?? { x: 0, y: 0 };
}

function scrollFrameAt(context: PlayerContext, point: Point): string | null {
  const hit = hitTestPlayer(context.document, context.scene, context.layout, point);
  return hit ? scrollableAt(context.source, hit.layerId) : null;
}

function scrollTo(context: PlayerContext, frameId: string, offset: Point) {
  usePlayerStore.getState().setScroll(frameId, clampScroll(context.source, frameId, offset));
}

/** Scrolls by a wheel turn; false when nothing under the pointer scrolls. */
export function wheelScroll(context: PlayerContext, point: Point, delta: Point): boolean {
  const frameId = scrollFrameAt(context, point);
  if (!frameId) return false;
  const offset = currentOffset(frameId);
  const { scale } = context.layout;
  scrollTo(context, frameId, { x: offset.x + delta.x / scale, y: offset.y + delta.y / scale });
  return true;
}

/** A press that may turn into a drag-scroll, or null when nothing there scrolls. */
export function startScrollDrag(context: PlayerContext, point: Point): ScrollDrag | null {
  const frameId = scrollFrameAt(context, point);
  if (!frameId) return null;
  return { frameId, start: point, startOffset: currentOffset(frameId), isDragging: false };
}

/** Follows the pointer once it has moved far enough; true while dragging. */
export function moveScrollDrag(context: PlayerContext, drag: ScrollDrag, point: Point): boolean {
  const dx = point.x - drag.start.x;
  const dy = point.y - drag.start.y;
  if (!drag.isDragging && Math.hypot(dx, dy) < DRAG_SCROLL_PX) return false;
  drag.isDragging = true;
  const { scale } = context.layout;
  scrollTo(context, drag.frameId, {
    x: drag.startOffset.x - dx / scale,
    y: drag.startOffset.y - dy / scale,
  });
  return true;
}
