// Checks which screen a presentation starts on.
import { sampleDesign } from '../../testing/sampleDesign';
import { startScreen } from './startPresentation';

describe('where a presentation starts', () => {
  it('starts at the selected screen, else the first flow, else the first frame', () => {
    const { document, pageId, frame, inner, loose } = sampleDesign();
    expect(startScreen(document, pageId, [inner.id])).toBe(frame.id);
    expect(startScreen(document, pageId, [loose.id])).toBe(frame.id);
    expect(startScreen(document, pageId, [])).toBe(frame.id);
    const empty = { ...document, pages: [{ id: pageId, name: 'Empty', childIds: [] }] };
    expect(startScreen(empty, pageId, [])).toBeNull();
  });
});
