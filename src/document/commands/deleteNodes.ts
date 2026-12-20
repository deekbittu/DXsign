// Command that deletes layers and everything inside them. Undo puts each one back in its
// old place in the layer order.
import type { DxhDocument } from '../documentModel';
import type { DxhNode, NodeId } from '../nodes/nodeTypes';
import { withoutNodes } from '../nodes/nodeRecords';
import { childIdsOf, subtreeIds, withChildIds } from '../nodes/nodeTree';
import { messages } from '../../ui/messages';
import type { Command } from './command';

interface RemovedLayer {
  readonly nodes: readonly DxhNode[];
  readonly parentId: string;
  readonly index: number;
}

function removeLayer(document: DxhDocument, id: NodeId): [DxhDocument, RemovedLayer | null] {
  const node = document.nodes[id];
  if (!node) return [document, null];
  const ids = subtreeIds(document, id);
  const removedNodes = ids.flatMap((subtreeId) => document.nodes[subtreeId] ?? []);
  const nodes = withoutNodes(document.nodes, ids);
  const siblings = childIdsOf(document, node.parentId);
  const index = siblings.indexOf(id);
  const next = withChildIds(
    { ...document, nodes },
    node.parentId,
    siblings.filter((sibling) => sibling !== id),
  );
  return [next, { nodes: removedNodes, parentId: node.parentId, index }];
}

function restoreLayer(document: DxhDocument, removed: RemovedLayer): DxhDocument {
  const nodes = { ...document.nodes };
  for (const node of removed.nodes) nodes[node.id] = node;
  const siblings = [...childIdsOf(document, removed.parentId)];
  const rootId = removed.nodes[0]?.id;
  if (rootId) siblings.splice(removed.index, 0, rootId);
  return withChildIds({ ...document, nodes }, removed.parentId, siblings);
}

export function deleteNodesCommand(ids: readonly NodeId[]): Command {
  let removedLayers: RemovedLayer[] = [];
  return {
    label: messages.commands.deleteLayers,
    do: (document) => {
      removedLayers = [];
      let next = document;
      for (const id of ids) {
        const [afterRemove, removed] = removeLayer(next, id);
        next = afterRemove;
        if (removed) removedLayers.push(removed);
      }
      return next;
    },
    undo: (document) => [...removedLayers].reverse().reduce(restoreLayer, document),
  };
}
