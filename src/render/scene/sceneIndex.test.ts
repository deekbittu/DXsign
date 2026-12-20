// Checks the spatial index: queries return layers back to front, and after an edit only
// the old and new areas of the changed layer are reported for redraw.
import { sampleDesign } from '../../testing/sampleDesign';
import { SceneIndex } from './sceneIndex';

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
});
