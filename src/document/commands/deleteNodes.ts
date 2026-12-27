// Command that deletes layers and everything inside them. Groups left empty are removed
// too, and the others are refitted. Undo puts everything back in its old place.
import type { DxhDocument } from '../documentModel';
import { fitGroupsFrom } from '../nodes/groupFit';
import type { NodeId } from '../nodes/nodeTypes';
import { withoutNodes } from '../nodes/nodeRecords';
import { childIdsOf, subtreeIds, withChildIds } from '../nodes/nodeTree';
import { messages } from '../../ui/messages';
import type { Command } from './command';
import { editCommand } from './editCommand';

function removeLayer(document: DxhDocument, id: NodeId): DxhDocument {
  const node = document.nodes[id];
  if (!node) return document;
  const nodes = withoutNodes(document.nodes, subtreeIds(document, id));
  const siblings = childIdsOf(document, node.parentId).filter((sibling) => sibling !== id);
  return fitGroupsFrom(
    withChildIds({ ...document, nodes }, node.parentId, siblings),
    node.parentId,
  );
}

export function deleteLayers(document: DxhDocument, ids: readonly NodeId[]): DxhDocument {
  return ids.reduce(removeLayer, document);
}

export function deleteNodesCommand(ids: readonly NodeId[], label?: string): Command {
  return editCommand(label ?? messages.commands.deleteLayers, (document) =>
    deleteLayers(document, ids),
  );
}
