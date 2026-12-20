// Zoom and view commands used by shortcuts, the zoom menu and the status bar. They change
// only the camera, never the document.
import { unionRects } from '../../document/geometry/rect';
import { fitRect, viewportCenter, zoomAt, ZOOM_STEP, MAX_ZOOM } from '../camera/camera';
import { useEditorStore } from '../editorStore';
import { syncedScene } from '../tools/editorContext';
import { childIdsOf } from '../../document/nodes/nodeTree';
import { currentDocument, currentPageId } from '../tools/editorContext';
import type { NodeId } from '../../document/nodes/nodeTypes';

function zoomAroundCenter(nextZoom: number): void {
  const { camera, viewport, setCamera } = useEditorStore.getState();
  setCamera(zoomAt(camera, nextZoom, viewportCenter(viewport)));
}

export function zoomIn(): void {
  zoomAroundCenter(useEditorStore.getState().camera.zoom * ZOOM_STEP);
}

export function zoomOut(): void {
  zoomAroundCenter(useEditorStore.getState().camera.zoom / ZOOM_STEP);
}

export function zoomTo100(): void {
  zoomAroundCenter(1);
}

function fitLayers(ids: readonly NodeId[], maxZoom: number): boolean {
  const scene = syncedScene();
  const bounds = unionRects(ids.flatMap((id) => scene.get(id)?.bounds ?? []));
  const { viewport, setCamera } = useEditorStore.getState();
  if (!bounds || viewport.width === 0) return false;
  setCamera(fitRect(bounds, viewport, maxZoom));
  return true;
}

/** Shows every layer on the page; an empty page is centered on its origin at 100%. */
export function zoomToFit(): void {
  const ids = childIdsOf(currentDocument(), currentPageId());
  if (fitLayers(ids, 1)) return;
  const { viewport, setCamera } = useEditorStore.getState();
  const center = viewportCenter(viewport);
  setCamera({ zoom: 1, offsetX: center.x, offsetY: center.y });
}

export function zoomToSelection(): void {
  fitLayers(useEditorStore.getState().selectedIds, MAX_ZOOM);
}
