// Tests which layers Inspect mode measures between.
import { describe, expect, it } from 'vitest';
import { SceneIndex } from '../../render/scene/sceneIndex';
import { sampleDesign } from '../../testing/sampleDesign';
import { measureTarget } from './measureTarget';

function setup() {
  const design = sampleDesign();
  const scene = new SceneIndex();
  scene.sync(design.document, design.pageId);
  return { ...design, scene };
}

describe('measureTarget', () => {
  it('measures from the selection to the hovered layer', () => {
    const { document, scene, inner, loose } = setup();
    const target = measureTarget(document, scene, {
      selectedIds: [inner.id],
      hoveredId: loose.id,
      measureToParent: false,
    });
    expect(target?.selected).toEqual({ x: 110, y: 120, width: 50, height: 50 });
    expect(target?.otherId).toBe(loose.id);
  });

  it('measures to the parent frame while Alt is held', () => {
    const { document, scene, inner, frame, loose } = setup();
    const target = measureTarget(document, scene, {
      selectedIds: [inner.id],
      hoveredId: loose.id,
      measureToParent: true,
    });
    expect(target?.otherId).toBe(frame.id);
  });

  it('shows only the size when the hovered layer is the selected one', () => {
    const { document, scene, inner } = setup();
    const target = measureTarget(document, scene, {
      selectedIds: [inner.id],
      hoveredId: inner.id,
      measureToParent: false,
    });
    expect(target?.other).toBeNull();
  });

  it('has no parent to measure to for a layer on the page', () => {
    const { document, scene, loose } = setup();
    const target = measureTarget(document, scene, {
      selectedIds: [loose.id],
      hoveredId: null,
      measureToParent: true,
    });
    expect(target?.other).toBeNull();
  });

  it('measures nothing without a selection', () => {
    const { document, scene, loose } = setup();
    const input = { selectedIds: [], hoveredId: loose.id, measureToParent: false };
    expect(measureTarget(document, scene, input)).toBeNull();
  });
});
