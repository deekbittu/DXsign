// Checks that ready for dev marks go only on top-level frames and that undo removes them.
import { sampleDesign } from '../../testing/sampleDesign';
import { canMarkReady, isReadyForDev, readyForDevCommand, readyFrameIds } from './readyCommands';

const MARKED_AT = '2027-01-02T10:00:00.000Z';

describe('ready for dev', () => {
  it('marks only frames placed directly on the page', () => {
    const { document, frame, inner, loose } = sampleDesign();
    expect(canMarkReady(document, frame)).toBe(true);
    expect(canMarkReady(document, inner)).toBe(false);
    expect(canMarkReady(document, loose)).toBe(false);
    const command = readyForDevCommand('Mark', [frame.id, inner.id, loose.id], MARKED_AT);
    const after = command.do(document);
    expect(after.nodes[frame.id]).toMatchObject({ readyForDev: { markedAt: MARKED_AT } });
    expect(isReadyForDev(after.nodes[inner.id])).toBe(false);
    expect(after.nodes[loose.id]).toBe(document.nodes[loose.id]);
    expect(command.undo(after)).toEqual(document);
  });

  it('unmarks and lists the marked frames of a page', () => {
    const { document, pageId, frame } = sampleDesign();
    const marked = readyForDevCommand('Mark', [frame.id], MARKED_AT).do(document);
    expect(readyFrameIds(marked, pageId)).toEqual([frame.id]);
    const unmarked = readyForDevCommand('Unmark', [frame.id], null).do(marked);
    expect(unmarked.nodes[frame.id]).not.toHaveProperty('readyForDev');
    expect(readyFrameIds(unmarked, pageId)).toEqual([]);
  });
});
