// Checks the layers panel model: rows read front to back, the Ready for dev filter, and drops map to the right
// place in the document's back-to-front order.
import { sampleDesign } from '../../testing/sampleDesign';
import { ancestorIds, dropPlace, layerRows } from './layerTreeModel';

describe('layer tree model', () => {
  it('lists the front-most layer first, with frame children nested', () => {
    const { document, pageId, frame, inner, loose } = sampleDesign();
    const rows = layerRows(document, pageId, new Set([frame.id]));
    expect(rows.map((row) => row.id)).toEqual([loose.id, frame.id]);
    expect(rows[1]?.children?.map((row) => row.id)).toEqual([inner.id]);
    expect(rows[0]?.children).toBeUndefined();
    expect(rows[0]?.hasChildren).toBe(false);
  });

  it('lists only frames ready for dev when filtered', () => {
    const { document, pageId, frame } = sampleDesign();
    expect(layerRows(document, pageId, new Set(), true)).toEqual([]);
    const marked = {
      ...document,
      nodes: { ...document.nodes, [frame.id]: { ...frame, readyForDev: { markedAt: 'now' } } },
    };
    expect(layerRows(marked, pageId, new Set(), true).map((row) => row.id)).toEqual([frame.id]);
  });

  it('leaves out the layers inside closed frames', () => {
    const { document, pageId } = sampleDesign();
    const frameRow = layerRows(document, pageId, new Set())[1];
    expect(frameRow?.hasChildren).toBe(true);
    expect(frameRow?.children).toBeUndefined();
  });

  it('maps drops above, below and onto layers', () => {
    const { document, pageId, frame, inner, loose } = sampleDesign();
    const moving = new Set([inner.id]);
    expect(dropPlace(document, moving, loose.id, 'before')).toEqual({ parentId: pageId, index: 2 });
    expect(dropPlace(document, moving, frame.id, 'after')).toEqual({ parentId: pageId, index: 0 });
    expect(dropPlace(document, new Set([loose.id]), frame.id, 'on')).toEqual({
      parentId: frame.id,
      index: 1,
    });
    expect(dropPlace(document, moving, inner.id, 'on')).toBeNull();
    expect(dropPlace(document, new Set([frame.id]), loose.id, 'on')).toBeNull();
  });

  it('finds the frames around a layer', () => {
    const { document, frame, inner } = sampleDesign();
    expect([...ancestorIds(document, [inner.id])]).toEqual([frame.id]);
  });
});
