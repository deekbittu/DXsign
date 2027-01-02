// Dragging selected layers. The move is snapped to other layers' edges and centers (smart
// guides) and to whole pixels, shown live, and saved as one "Move layers" step. Holding
// Alt when the drag starts moves copies instead (duplicateDrag). On boards, dropping
// elements inside a section puts them in it.
import { previewNodeChanges, type NodeChanges } from '../../document/commands/updateNodes';
import { applyToPoint, invert, type Matrix, type Point } from '../../document/geometry/matrix';
import { parentPageMatrix } from '../../document/geometry/nodeTransform';
import { unionRects, type Rect } from '../../document/geometry/rect';
import type { NodeId } from '../../document/nodes/nodeTypes';
import { moveLayersCommand } from '../../whiteboard/sections/moveIntoSections';
import { visiblePageRect } from '../camera/camera';
import { useEditorStore } from '../editorStore';
import { snapRect } from '../snapping/snapRect';
import { collectSnapTargets, snapThreshold } from '../snapping/snapTargets';
import { ALL_EDGES } from '../snapping/snapTypes';
import { currentDocument, runCommand, showPreview, syncedScene } from './editorContext';
import { startDuplicateDrag } from './duplicateDrag';
import { hasDragged, type PointerInfo, type ToolSession } from './toolTypes';

/** Turns a page-space move into the same move in a parent's coordinates. */
function toParentDelta(pageToParent: Matrix, delta: Point): Point {
  const origin = applyToPoint(pageToParent, { x: 0, y: 0 });
  const moved = applyToPoint(pageToParent, delta);
  return { x: moved.x - origin.x, y: moved.y - origin.y };
}

function snappedDelta(start: Rect, raw: Point, targets: ReturnType<typeof collectSnapTargets>) {
  const { camera, view } = useEditorStore.getState();
  const moved = { ...start, x: start.x + raw.x, y: start.y + raw.y };
  const snap = snapRect(moved, targets, ALL_EDGES, snapThreshold(camera.zoom));
  let deltaX = raw.x + snap.deltaX;
  let deltaY = raw.y + snap.deltaY;
  if (view.snapToPixels) {
    deltaX = Math.round(start.x + deltaX) - start.x;
    deltaY = Math.round(start.y + deltaY) - start.y;
  }
  return { delta: { x: deltaX, y: deltaY }, guides: snap.guides };
}

/** Where the dragged layers start, and what they snap to. */
function dragSetup(ids: readonly NodeId[]) {
  const scene = syncedScene();
  const { camera, viewport } = useEditorStore.getState();
  return {
    startBounds: unionRects(ids.flatMap((id) => scene.get(id)?.bounds ?? [])),
    targets: collectSnapTargets(currentDocument(), scene, ids, visiblePageRect(camera, viewport)),
  };
}

export function startMoveSession(ids: readonly NodeId[], start: PointerInfo): ToolSession {
  const document = currentDocument();
  const { startBounds, targets } = dragSetup(ids);
  let changes: NodeChanges | null = null;
  let lastDelta: Point = { x: 0, y: 0 };
  const duplicate = start.altKey ? startDuplicateDrag(document, ids) : null;
  const layers = ids.flatMap((id) => {
    const node = document.nodes[id];
    return node ? [{ node, pageToParent: invert(parentPageMatrix(document, node)) }] : [];
  });

  const changesFor = (delta: Point): NodeChanges => {
    const result: Record<NodeId, { x: number; y: number }> = {};
    for (const { node, pageToParent } of layers) {
      const local = toParentDelta(pageToParent, delta);
      result[node.id] = { x: node.x + local.x, y: node.y + local.y };
    }
    return result;
  };

  return {
    move(info) {
      if (!startBounds || (!changes && !hasDragged(start.screen, info.screen))) return;
      const raw = { x: info.page.x - start.page.x, y: info.page.y - start.page.y };
      const { delta, guides } = snappedDelta(startBounds, raw, targets);
      changes = changesFor(delta);
      lastDelta = delta;
      useEditorStore.getState().setGuides(guides);
      showPreview(
        duplicate ? duplicate.preview(document, delta) : previewNodeChanges(document, changes),
      );
    },
    end() {
      useEditorStore.getState().setGuides([]);
      if (changes && duplicate) duplicate.finish(lastDelta);
      else if (changes) runCommand(moveLayersCommand(changes));
      else showPreview(null);
    },
    cancel: cancelMove,
  };
}

function cancelMove(): void {
  useEditorStore.getState().setGuides([]);
  showPreview(null);
}
