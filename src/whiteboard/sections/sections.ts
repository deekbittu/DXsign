// Sections: titled areas on a board. A section is a frame (its name is the title), so what
// sits in it moves, copies and deletes with it. Drawing a section takes in the elements
// already inside it; dragging elements into or out of a section moves them in or out.
import type { DxhDocument } from '../../document/documentModel';
import { moveLayers } from '../../document/commands/layerCommands';
import { createFrame, solidPaint, type NodePlacement } from '../../document/nodes/createNode';
import { pageBounds } from '../../document/geometry/nodeTransform';
import type { Rect } from '../../document/geometry/rect';
import type { DxhNode, FrameNode, NodeId } from '../../document/nodes/nodeTypes';
import { childIdsOf } from '../../document/nodes/nodeTree';
import { messages } from '../../ui/messages';
import { SOFT_COLORS } from '../model/boardTypes';

export const SECTION_OPACITY = 0.35;
const SECTION_RADIUS = 8;
export const DEFAULT_SECTION_COLOR = SOFT_COLORS[SOFT_COLORS.length - 2] ?? '#b9dcff';

export function isSection(node: DxhNode | undefined): node is FrameNode {
  return node?.type === 'frame' && node.section !== undefined;
}

export function createSection(placement: NodePlacement, color = DEFAULT_SECTION_COLOR): FrameNode {
  return {
    ...createFrame(placement, messages.whiteboard.sectionName),
    cornerRadius: SECTION_RADIUS,
    clipContent: false,
    fills: [solidPaint(color, SECTION_OPACITY)],
    section: { color },
  };
}

function contains(outer: Rect, inner: Rect): boolean {
  return (
    inner.x >= outer.x &&
    inner.y >= outer.y &&
    inner.x + inner.width <= outer.x + outer.width &&
    inner.y + inner.height <= outer.y + outer.height
  );
}

/** Top-level layers of the section's page that lie fully inside it. */
function layersInside(document: DxhDocument, section: FrameNode): NodeId[] {
  const box = pageBounds(document, section);
  return childIdsOf(document, section.parentId).filter((id) => {
    const node = document.nodes[id];
    return (
      node !== undefined &&
      id !== section.id &&
      !isSection(node) &&
      contains(box, pageBounds(document, node))
    );
  });
}

/** The document with every layer already inside the section moved into it. */
export function adoptLayers(document: DxhDocument, sectionId: NodeId): DxhDocument {
  const section = document.nodes[sectionId];
  if (!isSection(section)) return document;
  const inside = layersInside(document, section);
  return inside.length === 0 ? document : moveLayers(document, inside, section.id, 0);
}

/** The top-most section on the page that fully holds `node`, if any. */
function sectionHolding(document: DxhDocument, pageId: string, node: DxhNode): FrameNode | null {
  const box = pageBounds(document, node);
  const sections = childIdsOf(document, pageId)
    .map((id) => document.nodes[id])
    .filter((each): each is FrameNode => isSection(each) && each.id !== node.id);
  return sections.reverse().find((section) => contains(pageBounds(document, section), box)) ?? null;
}

/**
 * After moving `ids` on a board: layers dropped fully inside a section go into it, and
 * layers dragged out of their section go back onto the page.
 */
export function updateSectionMembership(
  document: DxhDocument,
  pageId: string,
  ids: readonly NodeId[],
): DxhDocument {
  let next = document;
  for (const id of ids) {
    const node = next.nodes[id];
    if (!node || isSection(node)) continue;
    const parent = next.nodes[node.parentId];
    const isLoose = node.parentId === pageId;
    if (!isLoose && !isSection(parent)) continue;
    const target = sectionHolding(next, pageId, node)?.id ?? pageId;
    if (target !== node.parentId)
      next = moveLayers(next, [id], target, childIdsOf(next, target).length);
  }
  return next;
}
