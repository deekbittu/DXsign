// Align and distribute. Works on page-space bounding boxes, so rotated layers and layers in
// different frames line up as they look. Several layers align to the box around all of
// them; a single layer aligns to its parent frame. Returns position changes, ready for
// updateNodesCommand. Layers inside Auto Layout frames are left to the layout.
import type { DxhDocument } from '../documentModel';
import { applyToPoint, invert } from '../geometry/matrix';
import { pageBounds, parentPageMatrix } from '../geometry/nodeTransform';
import { unionRects, type Rect } from '../geometry/rect';
import type { DxhNode, NodeId } from '../nodes/nodeTypes';
import type { NodeChanges } from '../commands/updateNodes';

const HALF = 0.5;
/** Distribute needs at least this many layers. */
export const MIN_TO_DISTRIBUTE = 3;

export type AlignEdge = 'left' | 'center-x' | 'right' | 'top' | 'center-y' | 'bottom';
export type DistributeAxis = 'horizontal' | 'vertical';

interface Item {
  readonly node: DxhNode;
  readonly bounds: Rect;
}

function movableItems(document: DxhDocument, ids: readonly NodeId[]): Item[] {
  return ids.flatMap((id) => {
    const node = document.nodes[id];
    if (!node || node.locked) return [];
    const parent = document.nodes[node.parentId];
    if (parent?.type === 'frame' && parent.autoLayout) return [];
    return [{ node, bounds: pageBounds(document, node) }];
  });
}

/** Turns a page-space shift into the layer's new x and y. */
function shifted(document: DxhDocument, node: DxhNode, dx: number, dy: number) {
  const toParent = invert(parentPageMatrix(document, node));
  const origin = applyToPoint(toParent, { x: 0, y: 0 });
  const moved = applyToPoint(toParent, { x: dx, y: dy });
  return { x: node.x + moved.x - origin.x, y: node.y + moved.y - origin.y };
}

function target(edge: AlignEdge, area: Rect, bounds: Rect): { dx: number; dy: number } {
  switch (edge) {
    case 'left':
      return { dx: area.x - bounds.x, dy: 0 };
    case 'center-x':
      return { dx: area.x + (area.width - bounds.width) * HALF - bounds.x, dy: 0 };
    case 'right':
      return { dx: area.x + area.width - bounds.x - bounds.width, dy: 0 };
    case 'top':
      return { dx: 0, dy: area.y - bounds.y };
    case 'center-y':
      return { dx: 0, dy: area.y + (area.height - bounds.height) * HALF - bounds.y };
    default:
      return { dx: 0, dy: area.y + area.height - bounds.y - bounds.height };
  }
}

function alignArea(document: DxhDocument, items: readonly Item[]): Rect | null {
  if (items.length > 1) return unionRects(items.map((item) => item.bounds));
  const parent = items[0] && document.nodes[items[0].node.parentId];
  return parent ? pageBounds(document, parent) : null;
}

export function alignChanges(
  document: DxhDocument,
  ids: readonly NodeId[],
  edge: AlignEdge,
): NodeChanges {
  const items = movableItems(document, ids);
  const area = alignArea(document, items);
  if (!area) return {};
  const changes: Record<NodeId, Partial<DxhNode>> = {};
  for (const { node, bounds } of items) {
    const { dx, dy } = target(edge, area, bounds);
    if (dx !== 0 || dy !== 0) changes[node.id] = shifted(document, node, dx, dy);
  }
  return changes;
}

/** Equal gaps between layers, keeping the first and last in place. */
export function distributeChanges(
  document: DxhDocument,
  ids: readonly NodeId[],
  axis: DistributeAxis,
): NodeChanges {
  const items = movableItems(document, ids);
  if (items.length < MIN_TO_DISTRIBUTE) return {};
  const horizontal = axis === 'horizontal';
  const start = (rect: Rect) => (horizontal ? rect.x : rect.y);
  const size = (rect: Rect) => (horizontal ? rect.width : rect.height);
  const sorted = [...items].sort((a, b) => start(a.bounds) - start(b.bounds));
  const first = sorted[0]?.bounds;
  const last = sorted[sorted.length - 1]?.bounds;
  if (!first || !last) return {};
  const used = sorted.reduce((sum, item) => sum + size(item.bounds), 0);
  const gap = (start(last) + size(last) - start(first) - used) / (sorted.length - 1);
  const changes: Record<NodeId, Partial<DxhNode>> = {};
  let cursor = start(first);
  for (const { node, bounds } of sorted) {
    const delta = cursor - start(bounds);
    if (delta !== 0)
      changes[node.id] = shifted(document, node, horizontal ? delta : 0, horizontal ? 0 : delta);
    cursor += size(bounds) + gap;
  }
  return changes;
}
