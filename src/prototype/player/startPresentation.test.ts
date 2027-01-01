// Checks which screen a presentation starts on.
import { sampleDesign } from '../../testing/sampleDesign';
import { flowAfter, startScreen } from './startPresentation';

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

describe('switching flows', () => {
  it('steps through the flows and wraps around', () => {
    const flows = ['a', 'b', 'c'].map((id) => ({ id, name: id, startFrameId: id }));
    expect(flowAfter(flows, 'a', 1)?.id).toBe('b');
    expect(flowAfter(flows, 'c', 1)?.id).toBe('a');
    expect(flowAfter(flows, 'a', -1)?.id).toBe('c');
    expect(flowAfter(flows, 'elsewhere', 1)?.id).toBe('a');
    expect(flowAfter([], 'a', 1)).toBeNull();
  });
});
