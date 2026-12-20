// How tools receive pointer input. A press starts a session that gets every move until the
// pointer is released (end) or Escape is pressed (cancel). Sessions show their result as a
// live preview and turn it into one undoable command when they end.
import type { Point } from '../../document/geometry/matrix';

export interface PointerInfo {
  /** CSS pixels from the canvas's top-left corner. */
  readonly screen: Point;
  /** The same point in page coordinates. */
  readonly page: Point;
  readonly shiftKey: boolean;
  readonly altKey: boolean;
  /** Ctrl on Windows and Linux, Cmd on macOS. */
  readonly commandKey: boolean;
}

export interface ToolSession {
  move(info: PointerInfo): void;
  end(info: PointerInfo): void;
  cancel(): void;
}

export interface Tool {
  /** Pointer moved with no button held. Returns the cursor to show. */
  hover(info: PointerInfo): string;
  press(info: PointerInfo): ToolSession | null;
}

/** Pointer travel (CSS pixels) before a press becomes a drag, so clicks don't move layers. */
export const DRAG_THRESHOLD_PX = 3;

export function hasDragged(start: Point, current: Point): boolean {
  return Math.hypot(current.x - start.x, current.y - start.y) >= DRAG_THRESHOLD_PX;
}
