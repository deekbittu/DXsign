// Helpers for the document's map of layers by ID.
import type { DxhNode, NodeId } from './nodeTypes';

/** A copy of the map without the given layers. */
export function withoutNodes(
  nodes: Readonly<Record<NodeId, DxhNode>>,
  ids: Iterable<NodeId>,
): Record<NodeId, DxhNode> {
  const removed = new Set(ids);
  const kept: Record<NodeId, DxhNode> = {};
  for (const [id, node] of Object.entries(nodes)) if (!removed.has(id)) kept[id] = node;
  return kept;
}
