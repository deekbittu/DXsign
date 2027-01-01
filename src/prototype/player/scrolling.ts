// Scrolling in the presentation: how far a frame can scroll (its content past its edges),
// which frame a wheel or drag scrolls, where a "scroll to" link goes, and a copy of the
// shown frames with their content moved by the scroll. Fixed layers don't move.
import type { DxhDocument } from '../../document/documentModel';
import type { Point } from '../../document/geometry/matrix';
import { childIdsOf, subtreeIds } from '../../document/nodes/nodeTree';
import type { DxhNode, FrameNode, NodeId } from '../../document/nodes/nodeTypes';

export type ScrollOffsets = Readonly<Record<NodeId, Point>>;

const NO_SCROLL: Point = { x: 0, y: 0 };

function scrollingFrame(node: DxhNode | undefined): FrameNode | null {
  return node?.type === 'frame' && (node.scrolling ?? 'none') !== 'none' ? node : null;
}

function scrolls(node: DxhNode): boolean {
  return node.scrollBehavior !== 'fixed';
}

/** How far the frame can scroll on each axis it scrolls on. */
export function maxScroll(document: DxhDocument, frameId: NodeId): Point {
  const frame = scrollingFrame(document.nodes[frameId]);
  if (!frame) return NO_SCROLL;
  let right = frame.width;
  let bottom = frame.height;
  for (const id of frame.childIds) {
    const child = document.nodes[id];
    if (!child || !scrolls(child) || !child.visible) continue;
    right = Math.max(right, child.x + child.width);
    bottom = Math.max(bottom, child.y + child.height);
  }
  const axis = frame.scrolling;
  return {
    x: axis === 'horizontal' || axis === 'both' ? right - frame.width : 0,
    y: axis === 'vertical' || axis === 'both' ? bottom - frame.height : 0,
  };
}

export function clampScroll(document: DxhDocument, frameId: NodeId, offset: Point): Point {
  const most = maxScroll(document, frameId);
  return {
    x: Math.min(most.x, Math.max(0, offset.x)),
    y: Math.min(most.y, Math.max(0, offset.y)),
  };
}

/** The nearest frame around the layer (or the layer itself) that has room to scroll. */
export function scrollableAt(document: DxhDocument, layerId: NodeId): NodeId | null {
  for (let node = document.nodes[layerId]; node; node = document.nodes[node.parentId]) {
    const most = maxScroll(document, node.id);
    if (most.x > 0 || most.y > 0) return node.id;
  }
  return null;
}

/** For a "scroll to" link: the frame to scroll and the offset that brings the layer in. */
export function scrollToLayer(
  document: DxhDocument,
  targetId: NodeId,
): { readonly frameId: NodeId; readonly offset: Point } | null {
  let x = 0;
  let y = 0;
  for (let node = document.nodes[targetId]; node; node = document.nodes[node.parentId]) {
    const parent = document.nodes[node.parentId];
    x += node.x;
    y += node.y;
    if (parent && scrollableAt(document, parent.id) === parent.id) {
      return { frameId: parent.id, offset: clampScroll(document, parent.id, { x, y }) };
    }
  }
  return null;
}

/** Only the shown frames, with scrolled content moved, for drawing and hit testing. */
export function scrolledDocument(
  document: DxhDocument,
  pageId: string,
  frameIds: readonly NodeId[],
  scroll: ScrollOffsets,
): DxhDocument {
  const nodes: Record<NodeId, DxhNode> = {};
  const shown = childIdsOf(document, pageId).filter((id) => frameIds.includes(id));
  for (const rootId of shown) {
    for (const id of subtreeIds(document, rootId)) {
      const node = document.nodes[id];
      const offset = node ? scroll[node.parentId] : undefined;
      if (!node) continue;
      nodes[id] =
        offset && scrolls(node) ? { ...node, x: node.x - offset.x, y: node.y - offset.y } : node;
    }
  }
  const pages = document.pages.map((page) =>
    page.id === pageId ? { ...page, childIds: shown } : page,
  );
  return { ...document, pages, nodes };
}
