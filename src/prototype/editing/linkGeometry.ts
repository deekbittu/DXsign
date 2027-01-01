// Where prototype links start and end on the canvas, and which frame a dragged link
// would go to. Links start at the middle of the source layer's right edge and end at the
// near side of the target frame, so arrows read left to right like a flow.
import type { DxhDocument } from '../../document/documentModel';
import type { Point } from '../../document/geometry/matrix';
import { rectContainsPoint, type Rect } from '../../document/geometry/rect';
import type { NodeId } from '../../document/nodes/nodeTypes';
import { childIdsOf, isAncestor } from '../../document/nodes/nodeTree';
import { framePoint, selectionFrame } from '../../editor/selection/selectionFrame';
import type { SceneIndex } from '../../render/scene/sceneIndex';
import { actionTarget } from '../model/reactionCleanup';

const HALF = 0.5;

export interface PageLink {
  readonly fromId: NodeId;
  readonly toId: NodeId;
  readonly reactionId: string;
}

/** The dot people drag to make a link: the middle of the layer's right edge. */
export function linkHandlePoint(scene: SceneIndex, id: NodeId): Point | null {
  const frame = selectionFrame(scene, [id]);
  return frame ? framePoint(frame, 1, HALF) : null;
}

/** Every link on the page whose two ends are drawn. */
export function pageLinks(document: DxhDocument, scene: SceneIndex): PageLink[] {
  const links: PageLink[] = [];
  for (const node of Object.values(document.nodes)) {
    if (!node.reactions || !scene.get(node.id)) continue;
    for (const reaction of node.reactions) {
      const toId = actionTarget(reaction.action);
      if (toId !== null && scene.get(toId)) {
        links.push({ fromId: node.id, toId, reactionId: reaction.id });
      }
    }
  }
  return links;
}

/** The end point on the target: its left edge, or its right edge when it lies behind. */
export function linkEndPoint(from: Point, target: Rect): Point {
  const y = target.y + target.height * HALF;
  const isBehind = target.x + target.width * HALF < from.x;
  return { x: isBehind ? target.x + target.width : target.x, y };
}

/** The top-level frame under `point` that a link from `fromId` may go to. */
export function linkTargetAt(
  document: DxhDocument,
  pageId: string,
  scene: SceneIndex,
  point: Point,
  fromId: NodeId,
): NodeId | null {
  const source = document.nodes[fromId];
  const ids = childIdsOf(document, pageId);
  for (let index = ids.length - 1; index >= 0; index -= 1) {
    const id = ids[index] ?? '';
    const item = scene.get(id);
    if (item?.node.type !== 'frame' || !rectContainsPoint(item.bounds, point)) continue;
    if (id === fromId || (source && isAncestor(document, id, source))) return null;
    return id;
  }
  return null;
}
