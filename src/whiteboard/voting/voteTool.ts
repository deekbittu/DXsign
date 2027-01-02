// The vote tool, on while voting: a click on a sticky note or shape adds a vote from the
// person in "Voting as", while they have votes left; Shift+click takes one of their
// votes back.
import { updateNodesCommand } from '../../document/commands/updateNodes';
import { hitTestPoint } from '../../editor/selection/hitTest';
import { currentDocument, runCommand, syncedScene } from '../../editor/tools/editorContext';
import type { PointerInfo, Tool } from '../../editor/tools/toolTypes';
import { messages } from '../../ui/messages';
import { useVotingStore } from './votingStore';
import { canBeVotedFor, votesUsed, withoutVote, withVote } from './votes';

function vote(info: PointerInfo): void {
  const { voter, votesEach } = useVotingStore.getState();
  const name = voter.trim();
  if (name === '') return;
  const document = currentDocument();
  const hit = hitTestPoint(document, syncedScene(), info.page, false) ?? undefined;
  if (!canBeVotedFor(hit)) return;
  if (info.shiftKey) {
    const votes = withoutVote(hit, name);
    if (votes)
      runCommand(updateNodesCommand(messages.commands.removeVote, { [hit.id]: { votes } }));
    return;
  }
  if (votesUsed(document, name) >= votesEach) return;
  const votes = withVote(hit, name);
  runCommand(updateNodesCommand(messages.commands.vote, { [hit.id]: { votes } }));
}

export const voteTool: Tool = {
  hover: () => 'pointer',
  press: (start) => ({
    move() {
      // Votes are counted on release, where the press was.
    },
    end() {
      vote(start);
    },
    cancel() {
      // Nothing was counted yet.
    },
  }),
};
