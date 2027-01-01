// Undoable changes to prototype links. Each works on one layer's list of links, found by
// the link's stable ID, so editing one link never touches the others.
import type { DxhDocument } from '../../document/documentModel';
import type { Command } from '../../document/commands/command';
import { editCommand } from '../../document/commands/editCommand';
import type { NodeId } from '../../document/nodes/nodeTypes';
import { messages } from '../../ui/messages';
import type { PresentationSettings, Reaction } from './reactionTypes';

type ReactionsEdit = (reactions: readonly Reaction[]) => readonly Reaction[];

function editReactions(document: DxhDocument, nodeId: NodeId, edit: ReactionsEdit): DxhDocument {
  const node = document.nodes[nodeId];
  if (!node) return document;
  const reactions = edit(node.reactions ?? []);
  const next = { ...node };
  if (reactions.length > 0) next.reactions = reactions;
  else Reflect.deleteProperty(next, 'reactions');
  return { ...document, nodes: { ...document.nodes, [nodeId]: next } };
}

export function addReactionCommand(nodeId: NodeId, reaction: Reaction): Command {
  return editCommand(messages.commands.addLink, (document) =>
    editReactions(document, nodeId, (reactions) => [...reactions, reaction]),
  );
}

/** Replaces the link with the same ID. */
export function updateReactionCommand(nodeId: NodeId, reaction: Reaction): Command {
  return editCommand(messages.commands.changeLink, (document) =>
    editReactions(document, nodeId, (reactions) =>
      reactions.map((existing) => (existing.id === reaction.id ? reaction : existing)),
    ),
  );
}

export function removeReactionCommand(nodeId: NodeId, reactionId: string): Command {
  return editCommand(messages.commands.removeLink, (document) =>
    editReactions(document, nodeId, (reactions) =>
      reactions.filter((reaction) => reaction.id !== reactionId),
    ),
  );
}

/** Sets how the presentation view shows a page (its device size and background). */
export function presentationCommand(pageId: string, presentation: PresentationSettings): Command {
  return editCommand(messages.commands.changePresentation, (document) => ({
    ...document,
    pages: document.pages.map((page) => (page.id === pageId ? { ...page, presentation } : page)),
  }));
}
