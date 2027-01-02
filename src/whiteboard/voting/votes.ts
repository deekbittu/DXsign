// Votes on board elements. Sticky notes and board shapes can be voted for; each vote is
// the voter's name in the element's `votes` list, so one person can vote for an element
// more than once, up to their votes each.
import type { DxhDocument } from '../../document/documentModel';
import type { DxhNode, FrameNode, NodeId } from '../../document/nodes/nodeTypes';

export function canBeVotedFor(node: DxhNode | undefined): node is FrameNode {
  return node?.type === 'frame' && (node.sticky !== undefined || node.boardShape !== undefined);
}

/** Every element on the board with at least one vote, most votes first. */
export function votedElements(document: DxhDocument): FrameNode[] {
  return Object.values(document.nodes)
    .filter((node): node is FrameNode => canBeVotedFor(node) && (node.votes?.length ?? 0) > 0)
    .sort((first, second) => (second.votes?.length ?? 0) - (first.votes?.length ?? 0));
}

/** How many votes `voter` has used on the whole board. */
export function votesUsed(document: DxhDocument, voter: string): number {
  return Object.values(document.nodes).reduce(
    (count, node) =>
      count + (node.type === 'frame' ? (node.votes ?? []).filter((v) => v === voter).length : 0),
    0,
  );
}

/** The element's votes with one more from `voter`. */
export function withVote(node: FrameNode, voter: string): readonly string[] {
  return [...(node.votes ?? []), voter];
}

/** The element's votes with one of `voter`'s taken back, or null if they have none there. */
export function withoutVote(node: FrameNode, voter: string): readonly string[] | null {
  const votes = node.votes ?? [];
  const index = votes.lastIndexOf(voter);
  if (index < 0) return null;
  return votes.filter((_, at) => at !== index);
}

/** The document with every vote removed (each voted element keeps an empty list). */
export function withoutAllVotes(document: DxhDocument): DxhDocument {
  const cleared: Record<NodeId, DxhNode> = {};
  for (const node of Object.values(document.nodes)) {
    if (node.type === 'frame' && node.votes !== undefined)
      cleared[node.id] = { ...node, votes: [] };
  }
  return { ...document, nodes: { ...document.nodes, ...cleared } };
}
