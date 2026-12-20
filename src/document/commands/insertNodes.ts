// Command that adds new layers to a page or frame, on top of the layers already there.
import type { DxhNode } from '../nodes/nodeTypes';
import { withoutNodes } from '../nodes/nodeRecords';
import { childIdsOf, withChildIds } from '../nodes/nodeTree';
import type { DxhDocument } from '../documentModel';
import type { Command } from './command';

function addNode(document: DxhDocument, node: DxhNode): DxhDocument {
  const withNode = { ...document, nodes: { ...document.nodes, [node.id]: node } };
  return withChildIds(withNode, node.parentId, [...childIdsOf(withNode, node.parentId), node.id]);
}

function removeNode(document: DxhDocument, node: DxhNode): DxhDocument {
  const nodes = withoutNodes(document.nodes, [node.id]);
  const childIds = childIdsOf(document, node.parentId).filter((id) => id !== node.id);
  return withChildIds({ ...document, nodes }, node.parentId, childIds);
}

export function insertNodesCommand(label: string, nodes: readonly DxhNode[]): Command {
  return {
    label,
    do: (document) => nodes.reduce(addNode, document),
    undo: (document) => [...nodes].reverse().reduce(removeNode, document),
  };
}
