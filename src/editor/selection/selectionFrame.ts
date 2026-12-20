// The box drawn around the selection and its handles. One layer: its own rotated box.
// Several layers: one upright box around all of them. Positions are in page coordinates.
import { applyToPoint, translation, type Matrix, type Point } from '../../document/geometry/matrix';
import { unionRects } from '../../document/geometry/rect';
import type { NodeId } from '../../document/nodes/nodeTypes';
import type { SceneIndex } from '../../render/scene/sceneIndex';

export type HandleId = 'nw' | 'n' | 'ne' | 'e' | 'se' | 's' | 'sw' | 'w';

export interface SelectionFrame {
  /** Maps the box's own coordinates (0..width, 0..height) to the page. */
  readonly matrix: Matrix;
  readonly width: number;
  readonly height: number;
  /** Degrees; 0 when several layers are selected. */
  readonly rotation: number;
}

const HALF = 0.5;

/** Where each handle sits, as a fraction of the box's width and height. */
export const HANDLE_FRACTIONS: Readonly<Record<HandleId, readonly [number, number]>> = {
  nw: [0, 0],
  n: [HALF, 0],
  ne: [1, 0],
  e: [1, HALF],
  se: [1, 1],
  s: [HALF, 1],
  sw: [0, 1],
  w: [0, HALF],
};

export const HANDLE_IDS = Object.keys(HANDLE_FRACTIONS) as HandleId[];

export function selectionFrame(scene: SceneIndex, ids: readonly NodeId[]): SelectionFrame | null {
  const items = ids.flatMap((id) => scene.get(id) ?? []);
  const [only] = items;
  if (items.length === 1 && only) {
    return {
      matrix: only.matrix,
      width: only.node.width,
      height: only.node.height,
      rotation: only.node.rotation,
    };
  }
  const bounds = unionRects(items.map((item) => item.bounds));
  if (!bounds) return null;
  return {
    matrix: translation(bounds.x, bounds.y),
    width: bounds.width,
    height: bounds.height,
    rotation: 0,
  };
}

export function framePoint(frame: SelectionFrame, fractionX: number, fractionY: number): Point {
  return applyToPoint(frame.matrix, { x: frame.width * fractionX, y: frame.height * fractionY });
}

export function handlePosition(frame: SelectionFrame, handle: HandleId): Point {
  const [fractionX, fractionY] = HANDLE_FRACTIONS[handle];
  return framePoint(frame, fractionX, fractionY);
}

export function frameCorners(frame: SelectionFrame): Point[] {
  return [
    framePoint(frame, 0, 0),
    framePoint(frame, 1, 0),
    framePoint(frame, 1, 1),
    framePoint(frame, 0, 1),
  ];
}
