// Adds a frame from a size preset. It goes to the right of everything on the page, lined
// up with the top of the content, so it never covers existing work; on an empty page it
// is centered in the view. The view moves to show it if it is off screen.
import { createFrame } from '../../document/nodes/createNode';
import { childIdsOf } from '../../document/nodes/nodeTree';
import { rectsIntersect, unionRects } from '../../document/geometry/rect';
import { screenToPage, viewportCenter, visiblePageRect } from '../camera/camera';
import { useEditorStore } from '../editorStore';
import { currentDocument, currentPageId, syncedScene } from '../tools/editorContext';
import type { FramePreset } from '../tools/framePresets';
import { finishShape } from '../tools/shapeTool';
import { messages } from '../../ui/messages';
import { zoomToSelection } from './viewActions';

const HALF = 0.5;
/** Space between the new frame and existing content. */
export const PRESET_GAP = 100;

function presetPosition(width: number, height: number) {
  const scene = syncedScene();
  const content = unionRects(
    childIdsOf(currentDocument(), currentPageId()).flatMap((id) => scene.get(id)?.bounds ?? []),
  );
  if (content)
    return { x: Math.round(content.x + content.width + PRESET_GAP), y: Math.round(content.y) };
  const { camera, viewport } = useEditorStore.getState();
  const center = screenToPage(camera, viewportCenter(viewport));
  return { x: Math.round(center.x - width * HALF), y: Math.round(center.y - height * HALF) };
}

export function addFramePreset(preset: FramePreset): void {
  const { width, height } = preset;
  const position = presetPosition(width, height);
  const name = messages.framePresets.name(preset);
  finishShape(createFrame({ parentId: currentPageId(), ...position, width, height }, name));
  const { camera, viewport } = useEditorStore.getState();
  const box = { ...position, width, height };
  if (!rectsIntersect(visiblePageRect(camera, viewport), box)) zoomToSelection();
}
