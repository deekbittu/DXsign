// Checks which layer a click or a selection box picks.
import { SceneIndex } from '../../render/scene/sceneIndex';
import { sampleDesign } from '../../testing/sampleDesign';
import { hitTestPoint, hitTestRect } from './hitTest';

function setup() {
  const design = sampleDesign();
  const scene = new SceneIndex();
  scene.sync(design.document, design.pageId);
  return { ...design, scene };
}

describe('hitTestPoint', () => {
  it('picks a layer directly inside a top-level frame', () => {
    const { document, scene, inner } = setup();
    expect(hitTestPoint(document, scene, { x: 120, y: 130 }, false)?.id).toBe(inner.id);
  });

  it('picks the frame where it has no layer on top', () => {
    const { document, scene, frame } = setup();
    expect(hitTestPoint(document, scene, { x: 400, y: 300 }, false)?.id).toBe(frame.id);
  });

  it('skips locked layers and empty space', () => {
    const { document, scene, loose, pageId } = setup();
    const locked = {
      ...document,
      nodes: { ...document.nodes, [loose.id]: { ...loose, locked: true } },
    };
    scene.sync(locked, pageId);
    expect(hitTestPoint(locked, scene, { x: 620, y: 10 }, false)).toBeNull();
    expect(hitTestPoint(locked, scene, { x: -50, y: -50 }, false)).toBeNull();
  });
});

describe('hitTestRect', () => {
  it('selects layers the box touches', () => {
    const { document, scene, loose } = setup();
    expect(hitTestRect(document, scene, { x: 590, y: -10, width: 30, height: 30 })).toEqual([
      loose.id,
    ]);
  });
});
