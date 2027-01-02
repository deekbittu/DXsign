// Checks the spatial index: queries return layers back to front, and after an edit only
// the old and new areas of the changed layer are reported for redraw; unchanged items are
// reused between builds.
import { sampleDesign } from '../../testing/sampleDesign';
import { buildSceneItems, SceneIndex } from './sceneIndex';

describe('SceneIndex', () => {
  it('finds layers in an area, back to front', () => {
    const { document, pageId, frame, inner } = sampleDesign();
    const scene = new SceneIndex();
    scene.sync(document, pageId);
    expect(scene.size).toBe(3);
    const found = scene.query({ x: 115, y: 125, width: 1, height: 1 });
    expect(found.map((item) => item.node.id)).toEqual([frame.id, inner.id]);
  });

  it('asks for a full redraw first, then only the changed areas', () => {
    const { document, pageId, loose } = sampleDesign();
    const scene = new SceneIndex();
    scene.sync(document, pageId);
    expect(scene.takeChanges().full).toBe(true);
    const moved = { ...document, nodes: { ...document.nodes, [loose.id]: { ...loose, x: 700 } } };
    scene.sync(moved, pageId);
    const changes = scene.takeChanges();
    expect(changes.full).toBe(false);
    expect(changes.areas).toEqual([
      { x: 600, y: 0, width: 80, height: 40 },
      { x: 700, y: 0, width: 80, height: 40 },
    ]);
    expect(scene.query({ x: 610, y: 10, width: 1, height: 1 })).toEqual([]);
  });

  it('reuses unchanged items and moves the children of a moved frame', () => {
    const { document, pageId, frame, inner, loose } = sampleDesign();
    const before = buildSceneItems(document, pageId);
    const moved = { ...document, nodes: { ...document.nodes, [frame.id]: { ...frame, x: 500 } } };
    const after = buildSceneItems(moved, pageId, before);
    expect(after.get(loose.id)).toBe(before.get(loose.id));
    expect(after.get(inner.id)).not.toBe(before.get(inner.id));
    expect(after.get(inner.id)?.bounds).toEqual(
      buildSceneItems(moved, pageId).get(inner.id)?.bounds,
    );
  });

  it('leaves hidden layers out', () => {
    const { document, pageId, loose } = sampleDesign();
    const hidden = {
      ...document,
      nodes: { ...document.nodes, [loose.id]: { ...loose, visible: false } },
    };
    const scene = new SceneIndex();
    scene.sync(hidden, pageId);
    expect(scene.get(loose.id)).toBeUndefined();
  });

  it('clips layers above a mask to it, including what is inside them', () => {
    const { document, pageId, frame, inner, loose } = sampleDesign();
    const masked = {
      ...document,
      pages: [{ id: pageId, name: 'Page 1', childIds: [loose.id, frame.id] }],
      nodes: { ...document.nodes, [loose.id]: { ...loose, isMask: true } },
    };
    const items = buildSceneItems(masked, pageId);
    expect(items.get(loose.id)?.clipIds).toEqual([]);
    expect(items.get(frame.id)?.clipIds).toEqual([loose.id]);
    expect(items.get(inner.id)?.clipIds).toEqual([loose.id, frame.id]);
  });
});
