// Picks what Inspect mode measures: the selected layers' bounds, and the layer they are
// measured to (the hovered layer, or with Alt held the parent frame or group).
import type { DxhDocument } from '../../document/documentModel';
import { unionRects, type Rect } from '../../document/geometry/rect';
import type { NodeId } from '../../document/nodes/nodeTypes';
import type { SceneIndex } from '../../render/scene/sceneIndex';

export interface MeasureTarget {
  readonly selected: Rect;
  /** The layer measured to, or null to show the selection's size alone. */
  readonly other: Rect | null;
  readonly otherId: NodeId | null;
}

export interface MeasureInput {
  readonly selectedIds: readonly NodeId[];
  readonly hoveredId: NodeId | null;
  readonly measureToParent: boolean;
}

/** The shared parent of the selected layers, when it is a layer and not the page. */
function sharedParent(document: DxhDocument, ids: readonly NodeId[]): NodeId | null {
  const parents = new Set(ids.map((id) => document.nodes[id]?.parentId));
  if (parents.size !== 1) return null;
  const [parentId] = [...parents];
  return parentId !== undefined && document.nodes[parentId] ? parentId : null;
}

function otherLayer(document: DxhDocument, input: MeasureInput): NodeId | null {
  if (input.measureToParent) return sharedParent(document, input.selectedIds);
  const { hoveredId } = input;
  return hoveredId && !input.selectedIds.includes(hoveredId) ? hoveredId : null;
}

export function measureTarget(
  document: DxhDocument,
  scene: SceneIndex,
  input: MeasureInput,
): MeasureTarget | null {
  const bounds = input.selectedIds.flatMap((id) => {
    const item = scene.get(id);
    return item ? [item.bounds] : [];
  });
  const selected = unionRects(bounds);
  if (!selected) return null;
  const otherId = otherLayer(document, input);
  const other = otherId ? (scene.get(otherId)?.bounds ?? null) : null;
  return { selected, other, otherId: other ? otherId : null };
}
