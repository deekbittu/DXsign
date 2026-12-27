// Keeps layout sizing honest when a size is typed or dragged: a hug frame or a fill layer
// that gets a new width or height by hand becomes fixed on that axis. Also says which
// sizing modes make sense for a layer where it sits.
import type { DxhNode, LayoutSizing, LayoutSizingMode } from '../nodes/nodeTypes';

export const FIXED_SIZING: LayoutSizing = { horizontal: 'fixed', vertical: 'fixed' };

function axisMode(
  mode: LayoutSizingMode,
  changed: boolean,
  isAutoChild: boolean,
): LayoutSizingMode {
  if (!changed) return mode;
  // Inside an Auto Layout frame, hug and fill sizes come from the layout, so a size typed
  // by hand means the person wants it fixed.
  if (mode === 'fill' && isAutoChild) return 'fixed';
  if (mode === 'hug') return 'fixed';
  return mode;
}

/** The node after `change`, with hug and fill turned to fixed on axes sized by hand. */
export function fitLayoutSizing(
  node: DxhNode,
  change: Partial<DxhNode>,
  parent: DxhNode | undefined,
): DxhNode {
  const sizing = node.layoutSizing;
  if (!sizing || change.layoutSizing) return node;
  const isAutoChild = parent?.type === 'frame' && parent.autoLayout !== undefined;
  const next: LayoutSizing = {
    horizontal: axisMode(sizing.horizontal, change.width !== undefined, isAutoChild),
    vertical: axisMode(sizing.vertical, change.height !== undefined, isAutoChild),
  };
  if (next.horizontal === sizing.horizontal && next.vertical === sizing.vertical) return node;
  return { ...node, layoutSizing: next };
}

/** Hug is only for Auto Layout frames, fill only for layers inside one. */
export function allowedSizingModes(node: DxhNode, parent: DxhNode | undefined): LayoutSizingMode[] {
  const modes: LayoutSizingMode[] = ['fixed'];
  if (node.type === 'frame' && node.autoLayout) modes.push('hug');
  if (parent?.type === 'frame' && parent.autoLayout) modes.push('fill');
  return modes;
}
