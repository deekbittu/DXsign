// Collects the boxes a dragged selection can line up with: every other visible layer on
// the page near the visible area, including the frames that contain the selection.
import type { DxhDocument } from '../../document/documentModel';
import type { Rect } from '../../document/geometry/rect';
import { subtreeIds } from '../../document/nodes/nodeTree';
import type { NodeId } from '../../document/nodes/nodeTypes';
import type { SceneIndex } from '../../render/scene/sceneIndex';
import type { SnapTargets } from './snapTypes';

export function collectSnapTargets(
  document: DxhDocument,
  scene: SceneIndex,
  movingIds: readonly NodeId[],
  area: Rect,
): SnapTargets {
  const excluded = new Set(movingIds.flatMap((id) => subtreeIds(document, id)));
  const rects = scene
    .query(area)
    .filter((item) => !excluded.has(item.node.id))
    .map((item) => item.bounds);
  return { rects };
}

export function snapThreshold(zoom: number): number {
  const SNAP_DISTANCE_PX = 5;
  return SNAP_DISTANCE_PX / zoom;
}
