// Checks prototype links: adding, changing and removing them with undo, and that links
// and flows to deleted layers go away with the layer and come back on undo.
import { deleteNodesCommand } from '../../document/commands/deleteNodes';
import type { DxhDocument } from '../../document/documentModel';
import { sampleDesign } from '../../testing/sampleDesign';
import { countLinksTo } from './reactionCleanup';
import {
  addReactionCommand,
  removeReactionCommand,
  updateReactionCommand,
} from './reactionCommands';
import { newNavigateReaction } from './reactionDefaults';

function linked() {
  const design = sampleDesign();
  const reaction = newNavigateReaction(design.frame.id);
  const document = addReactionCommand(design.loose.id, reaction).do(design.document);
  return { ...design, reaction, document };
}

const reactionsOf = (document: DxhDocument, id: string) => document.nodes[id]?.reactions;

describe('prototype links', () => {
  it('adds a click link that navigates instantly, and undoes it', () => {
    const design = sampleDesign();
    const reaction = newNavigateReaction(design.frame.id);
    const command = addReactionCommand(design.loose.id, reaction);
    const after = command.do(design.document);
    expect(reactionsOf(after, design.loose.id)).toEqual([reaction]);
    expect(reaction).toMatchObject({ trigger: { type: 'click' }, transition: { type: 'instant' } });
    expect(reactionsOf(command.undo(after), design.loose.id)).toBeUndefined();
  });

  it('changes one link by its ID and removes it', () => {
    const { document, loose, reaction } = linked();
    const changed = { ...reaction, trigger: { type: 'hover' as const } };
    const after = updateReactionCommand(loose.id, changed).do(document);
    expect(reactionsOf(after, loose.id)).toEqual([changed]);
    const removed = removeReactionCommand(loose.id, reaction.id).do(after);
    expect(removed.nodes[loose.id]).not.toHaveProperty('reactions');
  });

  it('removes links and flows to a deleted frame, and brings them back on undo', () => {
    const design = linked();
    const flow = { id: 'flow_1', name: 'Start', startFrameId: design.frame.id };
    const page = { ...design.document.pages[0], flows: [flow] };
    const document = { ...design.document, pages: [page] } as DxhDocument;
    expect(countLinksTo(document, new Set([design.frame.id]))).toBe(2);
    const command = deleteNodesCommand([design.frame.id]);
    const after = command.do(document);
    expect(after.nodes[design.loose.id]).not.toHaveProperty('reactions');
    expect(after.pages[0]?.flows).toEqual([]);
    const undone = command.undo(after);
    expect(reactionsOf(undone, design.loose.id)).toEqual([design.reaction]);
    expect(undone.pages[0]?.flows).toEqual([flow]);
  });
});
