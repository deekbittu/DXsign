// Checks scroll limits, which frame scrolls, "scroll to" offsets and fixed layers.
import { sampleDesign } from '../../testing/sampleDesign';
import { clampScroll, maxScroll, scrollableAt, scrolledDocument, scrollToLayer } from './scrolling';

function tallFrame() {
  const { document, pageId, frame, inner } = sampleDesign();
  const below = { ...inner, id: 'below', name: 'Below', y: frame.height + 200 };
  const header = { ...inner, id: 'header', name: 'Header', scrollBehavior: 'fixed' as const };
  const scrolling = {
    ...frame,
    scrolling: 'vertical' as const,
    childIds: [inner.id, below.id, header.id],
  };
  const nodes = { ...document.nodes, [frame.id]: scrolling, below, header };
  return { document: { ...document, nodes }, pageId, frame: scrolling, inner, below, header };
}

describe('scrolling', () => {
  it('scrolls as far as the content reaches, on the frame’s axes only', () => {
    const { document, frame, below } = tallFrame();
    const bottom = below.y + below.height - frame.height;
    expect(maxScroll(document, frame.id)).toEqual({ x: 0, y: bottom });
    expect(clampScroll(document, frame.id, { x: 50, y: 99999 })).toEqual({ x: 0, y: bottom });
    const { document: plain, frame: still } = sampleDesign();
    expect(maxScroll(plain, still.id)).toEqual({ x: 0, y: 0 });
  });

  it('finds the frame to scroll and where "scroll to" goes', () => {
    const { document, frame, inner, below } = tallFrame();
    expect(scrollableAt(document, inner.id)).toBe(frame.id);
    expect(scrollToLayer(document, below.id)).toEqual({
      frameId: frame.id,
      offset: maxScroll(document, frame.id),
    });
  });

  it('moves scrolled content but not fixed layers', () => {
    const { document, pageId, frame, inner, header } = tallFrame();
    const scrolled = scrolledDocument(document, pageId, [frame.id], {
      [frame.id]: { x: 0, y: 30 },
    });
    expect(scrolled.nodes[inner.id]?.y).toBe(inner.y - 30);
    expect(scrolled.nodes[header.id]?.y).toBe(header.y);
    expect(scrolled.nodes[frame.id]?.y).toBe(frame.y);
    expect(Object.keys(scrolled.nodes)).toHaveLength(4);
  });
});
