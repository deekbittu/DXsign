// Turns the layer tree of a page into rows for the layers panel (front-most layer first,
// as people expect a list of layers to read; optionally only frames ready for dev), and
// turns a drop in the panel back into a place in the document's back-to-front order.
import type { DxhDocument } from '../../document/documentModel';
import { childIdsOf } from '../../document/nodes/nodeTree';
import { isContainer, type DxhNode, type NodeId } from '../../document/nodes/nodeTypes';
import { isReadyForDev } from '../../inspect/readyForDev/readyCommands';

export interface LayerRow {
  readonly id: NodeId;
  readonly node: DxhNode;
  /** True for frames and groups that hold layers, so the row shows an open/close arrow. */
  readonly hasChildren: boolean;
  /**
   * Child rows, front-most first, only for open rows: listing the layers inside closed
   * frames would make the panel rebuild thousands of hidden rows on every change.
   */
  readonly children: readonly LayerRow[] | undefined;
}

function rowsOf(
  document: DxhDocument,
  ids: readonly NodeId[],
  expanded: ReadonlySet<unknown>,
): LayerRow[] {
  const rows: LayerRow[] = [];
  for (let index = ids.length - 1; index >= 0; index -= 1) {
    const node = document.nodes[ids[index] ?? ''];
    if (!node) continue;
    const hasChildren = isContainer(node) && node.childIds.length > 0;
    const children =
      hasChildren && expanded.has(node.id) ? rowsOf(document, node.childIds, expanded) : undefined;
    rows.push({ id: node.id, node, hasChildren, children });
  }
  return rows;
}

/**
 * The page's rows, with the children of the rows in `expanded` listed under them. With
 * `readyOnly`, only the page's frames marked ready for dev (and what is inside them).
 */
export function layerRows(
  document: DxhDocument,
  pageId: string,
  expanded: ReadonlySet<unknown>,
  readyOnly = false,
): LayerRow[] {
  const ids = childIdsOf(document, pageId);
  const shown = readyOnly ? ids.filter((id) => isReadyForDev(document.nodes[id])) : ids;
  return rowsOf(document, shown, expanded);
}

export type DropPosition = 'before' | 'after' | 'on';

export interface LayerPlace {
  readonly parentId: string;
  /** Index in the parent's back-to-front list, counted without the moved layers. */
  readonly index: number;
}

/**
 * Where dropped layers go. "before" is above the target in the panel, so in front of it;
 * "after" is below, so behind it; "on" a frame or group puts them at its front.
 */
export function dropPlace(
  document: DxhDocument,
  moving: ReadonlySet<NodeId>,
  targetId: NodeId,
  position: DropPosition,
): LayerPlace | null {
  const target = document.nodes[targetId];
  if (!target || moving.has(targetId)) return null;
  if (position === 'on') {
    if (!isContainer(target)) return null;
    const rest = target.childIds.filter((id) => !moving.has(id));
    return { parentId: target.id, index: rest.length };
  }
  const rest = childIdsOf(document, target.parentId).filter((id) => !moving.has(id));
  const targetIndex = rest.indexOf(targetId);
  return {
    parentId: target.parentId,
    index: position === 'before' ? targetIndex + 1 : targetIndex,
  };
}

/** IDs of every frame and group around the layers, so the panel can open them. */
export function ancestorIds(document: DxhDocument, ids: readonly NodeId[]): Set<NodeId> {
  const ancestors = new Set<NodeId>();
  for (const id of ids) {
    let parent = document.nodes[document.nodes[id]?.parentId ?? ''];
    while (parent && !ancestors.has(parent.id)) {
      ancestors.add(parent.id);
      parent = document.nodes[parent.parentId];
    }
  }
  return ancestors;
}
