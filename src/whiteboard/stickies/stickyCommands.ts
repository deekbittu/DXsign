// Changes to sticky notes that the properties panel makes: a new paper color keeps the
// note's `sticky` data and its fill in step.
import { solidPaint } from '../../document/nodes/createNode';
import type { DxhNode } from '../../document/nodes/nodeTypes';
import { STICKY_COLOR_VALUES, STICKY_COLORS, type StickyColor } from '../model/boardTypes';

/** The note with `color`, or null when the layer is not a sticky note. */
export function recolorSticky(node: DxhNode, color: StickyColor): Partial<DxhNode> | null {
  if (node.type !== 'frame' || !node.sticky) return null;
  return {
    sticky: { ...node.sticky, color },
    fills: [solidPaint(STICKY_COLOR_VALUES[color])],
  };
}

/** The sticky color with this paper color ("#rrggbb", any case), if there is one. */
export function stickyColorFromHex(hex: string): StickyColor | null {
  const wanted = hex.toLowerCase();
  return STICKY_COLORS.find((color) => STICKY_COLOR_VALUES[color] === wanted) ?? null;
}
