// Keeps groups fitted to their children. A group's box always wraps its children, so after
// a child moves or resizes, the group is refitted (and its children shifted so nothing
// moves on the page). Resizing a group scales its children, and resizing a vector scales
// its points. A group left empty is removed.
import type { DxhDocument } from '../documentModel';
import { applyToPoint, radiansToDegrees, type Matrix } from '../geometry/matrix';
import { boundsWithMatrix, localMatrix } from '../geometry/nodeTransform';
import { unionRects, type Rect } from '../geometry/rect';
import { scalePaths } from '../geometry/vectorGeometry';
import { withoutNodes } from './nodeRecords';
import { childIdsOf, withChildIds } from './nodeTree';
import type { DxhNode, GroupNode, NodeId } from './nodeTypes';

const HALF = 0.5;
const SAME_EPSILON = 1e-9;

/** x, y and rotation that place a layer of the same size by a rigid matrix. */
export function placementFromMatrix(matrix: Matrix, node: DxhNode) {
  const center = applyToPoint(matrix, { x: node.width * HALF, y: node.height * HALF });
  return {
    x: center.x - node.width * HALF,
    y: center.y - node.height * HALF,
    rotation: radiansToDegrees(Math.atan2(matrix[1], matrix[0])),
  };
}

/** Box around the children, in the container's own coordinates. */
export function childrenBox(document: DxhDocument, childIds: readonly NodeId[]): Rect | null {
  const boxes = childIds.flatMap((id) => {
    const child = document.nodes[id];
    return child ? [boundsWithMatrix(localMatrix(child), child)] : [];
  });
  return unionRects(boxes);
}

function shiftChildren(
  nodes: Record<NodeId, DxhNode>,
  childIds: readonly NodeId[],
  dx: number,
  dy: number,
): void {
  for (const id of childIds) {
    const child = nodes[id];
    if (child) nodes[id] = { ...child, x: child.x + dx, y: child.y + dy };
  }
}

function fitGroup(document: DxhDocument, group: GroupNode): DxhDocument {
  const box = childrenBox(document, group.childIds);
  if (!box) return document;
  const unchanged =
    Math.abs(box.x) < SAME_EPSILON &&
    Math.abs(box.y) < SAME_EPSILON &&
    Math.abs(box.width - group.width) < SAME_EPSILON &&
    Math.abs(box.height - group.height) < SAME_EPSILON;
  if (unchanged) return document;
  const center = applyToPoint(localMatrix(group), {
    x: box.x + box.width * HALF,
    y: box.y + box.height * HALF,
  });
  const nodes = { ...document.nodes };
  nodes[group.id] = {
    ...group,
    x: center.x - box.width * HALF,
    y: center.y - box.height * HALF,
    width: box.width,
    height: box.height,
  };
  shiftChildren(nodes, group.childIds, -box.x, -box.y);
  return { ...document, nodes };
}

function removeEmptyGroup(document: DxhDocument, group: GroupNode): DxhDocument {
  const siblings = childIdsOf(document, group.parentId).filter((id) => id !== group.id);
  const nodes = withoutNodes(document.nodes, [group.id]);
  return withChildIds({ ...document, nodes }, group.parentId, siblings);
}

/** Refits the group with this ID and every group around it, removing empty ones. */
export function fitGroupsFrom(document: DxhDocument, containerId: string): DxhDocument {
  let next = document;
  let current = next.nodes[containerId];
  while (current?.type === 'group') {
    next =
      current.childIds.length === 0 ? removeEmptyGroup(next, current) : fitGroup(next, current);
    current = next.nodes[current.parentId];
  }
  return next;
}

/** The layer scaled by these factors; vector points scale with it. */
function scaledNode(node: DxhNode, scaleX: number, scaleY: number): DxhNode {
  const box = {
    x: node.x * scaleX,
    y: node.y * scaleY,
    width: node.width * scaleX,
    height: node.height * scaleY,
  };
  if (node.type === 'vector') {
    return { ...node, ...box, paths: scalePaths(node.paths, scaleX, scaleY) };
  }
  return { ...node, ...box };
}

function scaleChildren(
  nodes: Record<NodeId, DxhNode>,
  childIds: readonly NodeId[],
  scaleX: number,
  scaleY: number,
): void {
  for (const id of childIds) {
    const child = nodes[id];
    if (!child) continue;
    nodes[id] = scaledNode(child, scaleX, scaleY);
    if (child.type === 'group') scaleChildren(nodes, child.childIds, scaleX, scaleY);
  }
}

function scaleResizedGroups(
  before: DxhDocument,
  after: DxhDocument,
  ids: readonly NodeId[],
): DxhDocument {
  let nodes: Record<NodeId, DxhNode> | null = null;
  for (const id of ids) {
    const old = before.nodes[id];
    const node = after.nodes[id];
    if (!old || !node || (node.type !== 'group' && node.type !== 'vector')) continue;
    if (old.width === node.width && old.height === node.height) continue;
    if (node.type === 'vector' && old.type === 'vector' && node.paths !== old.paths) continue;
    nodes ??= { ...after.nodes };
    const scaleX = old.width > 0 ? node.width / old.width : 1;
    const scaleY = old.height > 0 ? node.height / old.height : 1;
    if (node.type === 'group') scaleChildren(nodes, node.childIds, scaleX, scaleY);
    else nodes[id] = { ...node, paths: scalePaths(node.paths, scaleX, scaleY) };
  }
  return nodes ? { ...after, nodes } : after;
}

/**
 * Brings groups up to date after the layers with these IDs were edited (from `before` to
 * `after`): resized groups scale their children, and groups around edited layers refit.
 */
export function syncGroups(
  before: DxhDocument,
  after: DxhDocument,
  ids: readonly NodeId[],
): DxhDocument {
  let next = scaleResizedGroups(before, after, ids);
  const parents = new Set(ids.flatMap((id) => next.nodes[id]?.parentId ?? []));
  for (const parentId of parents) next = fitGroupsFrom(next, parentId);
  return next;
}
