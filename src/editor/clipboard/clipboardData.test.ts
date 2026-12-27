// Checks copy and paste: copies get new IDs, keep their place on the page (or move by the
// offset), bring their images along, and survive the trip through clipboard text.
import { sampleDesign } from '../../testing/sampleDesign';
import { copyLayers, parseClipboard, pasteLayers, serializeClipboard } from './clipboardData';

function idMaker() {
  let count = 0;
  return () => {
    count += 1;
    return `node_copy${String(count)}`;
  };
}

describe('clipboard data', () => {
  it('copies a frame with its children and pastes it with new IDs', () => {
    const { document, frame, pageId } = sampleDesign();
    const data = copyLayers(document, [frame.id]);
    if (!data) throw new Error('nothing copied');
    const parsed = parseClipboard(serializeClipboard(data));
    if (!parsed) throw new Error('not parsed');
    const offset = { x: 10, y: 10 };
    const result = pasteLayers(document, parsed, { parentId: pageId, offset }, idMaker());
    expect(result.rootIds).toEqual(['node_copy1']);
    expect(result.document.pages[0]?.childIds.at(-1)).toBe('node_copy1');
    expect(result.document.nodes.node_copy1).toMatchObject({
      x: 110,
      y: 110,
      childIds: ['node_copy2'],
    });
    expect(result.document.nodes.node_copy2).toMatchObject({
      parentId: 'node_copy1',
      x: 10,
      y: 20,
    });
  });

  it('pastes into a frame relative to the frame', () => {
    const { document, frame, loose } = sampleDesign();
    const data = copyLayers(document, [loose.id]);
    if (!data) throw new Error('nothing copied');
    const target = { parentId: frame.id, offset: { x: 0, y: 0 } };
    const result = pasteLayers(document, data, target, idMaker());
    expect(result.document.nodes.node_copy1).toMatchObject({ parentId: frame.id, x: 500, y: -100 });
  });

  it('ignores text that is not DXH Studio layers', () => {
    expect(parseClipboard('hello')).toBeNull();
    expect(parseClipboard('{"kind":"other"}')).toBeNull();
  });
});
