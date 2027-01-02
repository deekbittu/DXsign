// Command that adds new layers to a page or frame, on top of the layers already there.
// Built on editCommand, so undo is exact and Auto Layout frames place new children.
import { isContainer, type DxhNode, type NodeId } from '../nodes/nodeTypes';
import { childIdsOf, withChildIds } from '../nodes/nodeTree';
import type { DxhDocument } from '../documentModel';
import type { Command } from './command';
import { editCommand } from './editCommand';

/**
 * The document with `nodes` added, each on top of its parent's children. The layers map
 * is copied once for the whole batch, so adding many layers to a big document stays fast.
 */
function addNodes(document: DxhDocument, nodes: readonly DxhNode[]): DxhDocument {
  const added = new Map<string, NodeId[]>();
  const all = { ...document.nodes };
  for (const node of nodes) {
    all[node.id] = node;
    const siblings = added.get(node.parentId) ?? [];
    siblings.push(node.id);
    added.set(node.parentId, siblings);
  }
  const pageChildren = new Map<string, NodeId[]>();
  for (const [parentId, ids] of added) {
    const parent = all[parentId];
    if (parent && isContainer(parent))
      all[parentId] = { ...parent, childIds: [...parent.childIds, ...ids] };
    else pageChildren.set(parentId, ids);
  }
  let next: DxhDocument = { ...document, nodes: all };
  for (const [pageId, ids] of pageChildren) {
    next = withChildIds(next, pageId, [...childIdsOf(next, pageId), ...ids]);
  }
  return next;
}

export function insertNodesCommand(label: string, nodes: readonly DxhNode[]): Command {
  return editCommand(label, (document) => addNodes(document, nodes));
}
