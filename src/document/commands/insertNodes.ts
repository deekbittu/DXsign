// Command that adds new layers to a page or frame, on top of the layers already there.
// Built on editCommand, so undo is exact and Auto Layout frames place new children.
import type { DxhNode } from '../nodes/nodeTypes';
import { childIdsOf, withChildIds } from '../nodes/nodeTree';
import type { DxhDocument } from '../documentModel';
import type { Command } from './command';
import { editCommand } from './editCommand';

function addNode(document: DxhDocument, node: DxhNode): DxhDocument {
  const withNode = { ...document, nodes: { ...document.nodes, [node.id]: node } };
  return withChildIds(withNode, node.parentId, [...childIdsOf(withNode, node.parentId), node.id]);
}

export function insertNodesCommand(label: string, nodes: readonly DxhNode[]): Command {
  return editCommand(label, (document) => nodes.reduce(addNode, document));
}
