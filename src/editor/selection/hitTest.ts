// Finds the layer under the pointer. A click picks the top-most layer, then climbs to the
// level people usually mean: a top-level layer, or a layer directly inside a top-level
// frame, and the outermost group around it. Holding Ctrl/Cmd picks the deepest layer.
// Sticky notes, board shapes and stamps are picked whole: their text is edited by double-clicking.
import type { DxhDocument } from '../../document/documentModel';
import { applyToPoint, invert, type Point } from '../../document/geometry/matrix';
import type { Rect } from '../../document/geometry/rect';
import { rectContainsPoint, rectsIntersect } from '../../document/geometry/rect';
import type { DxhNode, NodeId } from '../../document/nodes/nodeTypes';
import { shapeContainsPoint } from '../../document/geometry/shapeHitTest';
import type { SceneIndex, SceneItem } from '../../render/scene/sceneIndex';
import { wholeElementOf } from '../../whiteboard/model/textHolders';

function containsPoint(item: SceneItem, point: Point): boolean {
  const local = applyToPoint(invert(item.matrix), point);
  return local.x >= 0 && local.y >= 0 && local.x <= item.node.width && local.y <= item.node.height;
}

function isClippedAway(scene: SceneIndex, item: SceneItem, point: Point): boolean {
  return item.clipIds.some((clipId) => {
    const clip = scene.get(clipId);
    return clip ? !containsPoint(clip, point) : false;
  });
}

/** Depth below the page: 0 for a top-level layer. */
function depthOf(document: DxhDocument, node: DxhNode): number {
  let depth = 0;
  let parent = document.nodes[node.parentId];
  while (parent) {
    depth += 1;
    parent = document.nodes[parent.parentId];
  }
  return depth;
}

/** Climbs to a top-level layer, or a child of a top-level frame, then out of any groups. */
export function selectableAncestor(document: DxhDocument, node: DxhNode): DxhNode {
  const DEEPEST_DEFAULT_DEPTH = 1;
  let current = wholeElementOf(document, node) ?? node;
  while (depthOf(document, current) > DEEPEST_DEFAULT_DEPTH) {
    const parent = document.nodes[current.parentId];
    if (!parent) break;
    current = parent;
  }
  for (let parent = document.nodes[current.parentId]; parent?.type === 'group';) {
    current = parent;
    parent = document.nodes[current.parentId];
  }
  return current;
}

function shapeHit(item: SceneItem, point: Point, tolerance: number): boolean {
  return shapeContainsPoint(item.node, applyToPoint(invert(item.matrix), point), tolerance);
}

/** `tolerance` is extra reach in page units, so thin lines stay easy to click. */
export function hitTestPoint(
  document: DxhDocument,
  scene: SceneIndex,
  point: Point,
  pickDeepest: boolean,
  tolerance = 0,
): DxhNode | null {
  const area = {
    x: point.x - tolerance,
    y: point.y - tolerance,
    width: tolerance * 2,
    height: tolerance * 2,
  };
  for (const item of scene.query(area).reverse()) {
    if (item.node.locked || !shapeHit(item, point, tolerance)) continue;
    if (isClippedAway(scene, item, point)) continue;
    if (pickDeepest && wholeElementOf(document, item.node) === null) return item.node;
    return selectableAncestor(document, item.node);
  }
  return null;
}

/** Layers fully or partly inside a selection box, at the same level a click would pick. */
export function hitTestRect(document: DxhDocument, scene: SceneIndex, rect: Rect): NodeId[] {
  const ids = new Set<NodeId>();
  for (const item of scene.query(rect)) {
    if (item.node.locked || !rectsIntersect(item.bounds, rect)) continue;
    const target = selectableAncestor(document, item.node);
    const isFrameAroundBox =
      target.id === item.node.id &&
      target.type === 'frame' &&
      rectContainsPoint(item.bounds, { x: rect.x, y: rect.y }) &&
      rectContainsPoint(item.bounds, { x: rect.x + rect.width, y: rect.y + rect.height });
    if (!isFrameAroundBox) ids.add(target.id);
  }
  return [...ids];
}
