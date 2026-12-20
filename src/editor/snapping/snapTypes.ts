// Shapes shared by snapping and the guides drawn while snapping.
import type { Rect } from '../../document/geometry/rect';

/** A guide line drawn on the canvas, in page coordinates. */
export interface SnapGuide {
  /** "x" = a vertical line at x = position; "y" = a horizontal line at y = position. */
  readonly axis: 'x' | 'y';
  readonly position: number;
  /** Where the line starts and ends along the other axis. */
  readonly from: number;
  readonly to: number;
}

/** Edges of other layers that a moving layer can line up with. */
export interface SnapTargets {
  readonly rects: readonly Rect[];
}

export type EdgeKey = 'min' | 'mid' | 'max';

/** Which edges of the moving box may snap on each axis. */
export interface SnapEdges {
  readonly x: readonly EdgeKey[];
  readonly y: readonly EdgeKey[];
}

export const ALL_EDGES: SnapEdges = { x: ['min', 'mid', 'max'], y: ['min', 'mid', 'max'] };
