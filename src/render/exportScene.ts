// The scene of one layer prepared for export: the layer alone on a page, its spatial
// index, and the area everything it draws covers (strokes and shadows included).
import type { DxhDocument } from '../document/documentModel';
import { intersectRects, unionRects, type Rect } from '../document/geometry/rect';
import type { DxhNode, NodeId } from '../document/nodes/nodeTypes';
import { isolateLayer } from '../io/export/isolate';
import { SceneIndex, type SceneItem } from './scene/sceneIndex';

export interface ExportScene {
  readonly document: DxhDocument;
  readonly scene: SceneIndex;
  readonly area: Rect;
  /** Drawable items, back to front. */
  readonly items: readonly SceneItem[];
}

/** What an item draws, cut to the frames that clip it. */
function visibleArea(scene: SceneIndex, item: SceneItem): Rect | null {
  let area: Rect | null = item.paintBounds;
  for (const id of item.clipIds) {
    const clip = scene.get(id);
    if (area && clip) area = intersectRects(area, clip.bounds);
  }
  return area;
}

export function buildExportScene(source: DxhDocument, nodeId: NodeId): ExportScene | null {
  const isolated = isolateLayer(source, nodeId);
  if (!isolated) return null;
  const scene = new SceneIndex();
  scene.sync(isolated.document, isolated.pageId);
  const ids: NodeId[] = [];
  const collect = (id: NodeId) => {
    ids.push(id);
    const node = isolated.document.nodes[id];
    if (node && (node.type === 'frame' || node.type === 'group')) node.childIds.forEach(collect);
  };
  collect(nodeId);
  const items = ids.flatMap((id) => scene.get(id) ?? []).sort((a, b) => a.order - b.order);
  const area = unionRects(items.flatMap((item) => visibleArea(scene, item) ?? []));
  return area ? { document: isolated.document, scene, area, items } : null;
}

/** The layer and everything inside it. */
export function layerTree(document: DxhDocument, nodeId: NodeId): DxhNode[] {
  const node = document.nodes[nodeId];
  if (!node) return [];
  const children = node.type === 'frame' || node.type === 'group' ? node.childIds : [];
  return [node, ...children.flatMap((id) => layerTree(document, id))];
}

/** Opacity passed down from the containers around an item (export page only). */
export function inheritedOpacity(scene: SceneIndex, item: SceneItem): number {
  let opacity = 1;
  for (
    let parent = scene.get(item.node.parentId);
    parent;
    parent = scene.get(parent.node.parentId)
  ) {
    opacity *= parent.node.opacity;
  }
  return opacity;
}
