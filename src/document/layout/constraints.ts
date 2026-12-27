// Constraints: when a frame (without Auto Layout) is resized, each child keeps its distance
// to the left or right edge, to both (stretching), stays centered, or scales with it.
import type { Constraints, DxhNode } from '../nodes/nodeTypes';

const HALF = 0.5;
export const DEFAULT_CONSTRAINTS: Constraints = { horizontal: 'left', vertical: 'top' };

type Mode = 'start' | 'end' | 'both' | 'center' | 'scale';

const HORIZONTAL: Readonly<Record<Constraints['horizontal'], Mode>> = {
  left: 'start',
  right: 'end',
  'left-right': 'both',
  center: 'center',
  scale: 'scale',
};
const VERTICAL: Readonly<Record<Constraints['vertical'], Mode>> = {
  top: 'start',
  bottom: 'end',
  'top-bottom': 'both',
  center: 'center',
  scale: 'scale',
};

/** New position and size on one axis when the parent goes from `before` to `after`. */
export function constrainAxis(
  mode: Mode,
  position: number,
  size: number,
  before: number,
  after: number,
): { position: number; size: number } {
  const grow = after - before;
  switch (mode) {
    case 'end':
      return { position: position + grow, size };
    case 'both':
      return { position, size: Math.max(0, size + grow) };
    case 'center':
      return { position: position + grow * HALF, size };
    case 'scale': {
      const ratio = before > 0 ? after / before : 1;
      return { position: position * ratio, size: size * ratio };
    }
    default:
      return { position, size };
  }
}

/** The child after its parent frame was resized from `before` to `after`. */
export function constrainChild(
  child: DxhNode,
  before: { width: number; height: number },
  after: { width: number; height: number },
): DxhNode {
  const constraints = child.constraints ?? DEFAULT_CONSTRAINTS;
  const x = constrainAxis(
    HORIZONTAL[constraints.horizontal],
    child.x,
    child.width,
    before.width,
    after.width,
  );
  const y = constrainAxis(
    VERTICAL[constraints.vertical],
    child.y,
    child.height,
    before.height,
    after.height,
  );
  if (
    x.position === child.x &&
    y.position === child.y &&
    x.size === child.width &&
    y.size === child.height
  )
    return child;
  return { ...child, x: x.position, y: y.position, width: x.size, height: y.size };
}
