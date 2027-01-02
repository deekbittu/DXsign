// The "Move layers" step for a drag. On boards it also moves the dragged elements into a
// section they were dropped inside, or out of the section they were dragged out of.
import { editCommand } from '../../document/commands/editCommand';
import { updateNodesCommand, type NodeChanges } from '../../document/commands/updateNodes';
import type { Command } from '../../document/commands/command';
import { currentDocument, currentPageId } from '../../editor/tools/editorContext';
import { messages } from '../../ui/messages';
import { updateSectionMembership } from './sections';

export function moveLayersCommand(changes: NodeChanges): Command {
  const label = messages.commands.moveLayers;
  const move = updateNodesCommand(label, changes);
  if (currentDocument().type !== 'board') return move;
  const pageId = currentPageId();
  return editCommand(label, (document) =>
    updateSectionMembership(move.do(document), pageId, Object.keys(changes)),
  );
}
