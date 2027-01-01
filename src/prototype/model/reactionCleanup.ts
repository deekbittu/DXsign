// Keeps prototype links pointing at layers that exist. When layers are deleted, links to
// them and start flows that begin at them are removed in the same step, so undo brings
// both back together. Pasted layers lose links to layers that aren't in this design.
import type { DxhDocument, DxhPage } from '../../document/documentModel';
import type { DxhNode, NodeId } from '../../document/nodes/nodeTypes';
import type { Action, Reaction } from './reactionTypes';

/** The layer an action points at, if it points at one. */
export function actionTarget(action: Action): NodeId | null {
  return 'destinationId' in action ? action.destinationId : null;
}

function isLive(document: DxhDocument, reaction: Reaction): boolean {
  const target = actionTarget(reaction.action);
  return target === null || target in document.nodes;
}

function withLiveReactions(document: DxhDocument, node: DxhNode): DxhNode {
  const reactions = node.reactions;
  if (!reactions || reactions.every((reaction) => isLive(document, reaction))) return node;
  const kept = reactions.filter((reaction) => isLive(document, reaction));
  if (kept.length > 0) return { ...node, reactions: kept };
  const next = { ...node };
  Reflect.deleteProperty(next, 'reactions');
  return next;
}

function withLiveFlows(document: DxhDocument, page: DxhPage): DxhPage {
  const flows = page.flows;
  if (!flows || flows.every((flow) => flow.startFrameId in document.nodes)) return page;
  return { ...page, flows: flows.filter((flow) => flow.startFrameId in document.nodes) };
}

/** Links in the whole document, or in `ids` only, whose target is gone. */
function cleanNodes(document: DxhDocument, ids: Iterable<NodeId>): DxhDocument {
  let nodes: Record<NodeId, DxhNode> | null = null;
  for (const id of ids) {
    const node = document.nodes[id];
    if (!node?.reactions) continue;
    const cleaned = withLiveReactions(document, node);
    if (cleaned === node) continue;
    nodes ??= { ...document.nodes };
    nodes[id] = cleaned;
  }
  return nodes ? { ...document, nodes } : document;
}

/**
 * Removes links and flows whose layer is gone. `ids` are the layers the edit changed:
 * when any was removed every link is checked, otherwise only the changed layers' links.
 */
export function dropBrokenLinks(document: DxhDocument, ids: readonly NodeId[]): DxhDocument {
  const removedAny = ids.some((id) => !(id in document.nodes));
  const nodes = cleanNodes(document, removedAny ? Object.keys(document.nodes) : ids);
  if (!removedAny) return nodes;
  const pages = nodes.pages.map((page) => withLiveFlows(nodes, page));
  const changed = pages.some((page, index) => page !== nodes.pages[index]);
  return changed ? { ...nodes, pages } : nodes;
}

/**
 * How many links from other layers, and flows, point at the given layers: what deleting
 * them removes too, for the "links removed" message.
 */
export function countLinksTo(document: DxhDocument, ids: ReadonlySet<NodeId>): number {
  let count = 0;
  for (const node of Object.values(document.nodes)) {
    if (ids.has(node.id)) continue;
    for (const reaction of node.reactions ?? []) {
      const target = actionTarget(reaction.action);
      if (target !== null && ids.has(target)) count += 1;
    }
  }
  for (const page of document.pages)
    for (const flow of page.flows ?? []) if (ids.has(flow.startFrameId)) count += 1;
  return count;
}
