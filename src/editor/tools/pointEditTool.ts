// Point editing with the move tool: while a vector layer is open for editing, a press on
// one of its points selects it and drags it, a press on a handle drags the handle, and a
// press anywhere else ends editing. Each drag is one undo step.
import { previewNodeChanges, updateNodesCommand } from '../../document/commands/updateNodes';
import { applyToPoint, invert, type Point } from '../../document/geometry/matrix';
import { pageMatrix } from '../../document/geometry/nodeTransform';
import type { VectorNode, VectorPath } from '../../document/nodes/nodeTypes';
import { fitVectorToPaths } from '../../document/nodes/vectorFit';
import { messages } from '../../ui/messages';
import { useEditorStore } from '../editorStore';
import {
  deletePoint,
  hitPoint,
  moveHandle,
  movePoint,
  type PointHit,
} from '../vector/pointEditing';
import { isTextHolder } from '../../whiteboard/model/textHolders';
import { cellAt } from '../../whiteboard/tables/tables';
import { editHolderText } from '../../whiteboard/editing/holderEditing';
import { startTextEditing } from '../text/textEditing';
import { usePointEditStore } from '../vector/pointEditState';
import { currentDocument, runCommand, showPreview } from './editorContext';
import { hasDragged, type PointerInfo, type ToolSession } from './toolTypes';

/** How close (in screen pixels) a press must be to a point or handle to pick it. */
const POINT_HIT_PX = 6;

function editedVector(): VectorNode | null {
  const { layerId } = usePointEditStore.getState();
  const node = layerId ? currentDocument().nodes[layerId] : undefined;
  return node?.type === 'vector' ? node : null;
}

function toLocal(node: VectorNode, page: Point): Point {
  return applyToPoint(invert(pageMatrix(currentDocument(), node)), page);
}

function changesFor(node: VectorNode, paths: readonly VectorPath[]) {
  return { [node.id]: fitVectorToPaths(node, paths) };
}

function hitAt(node: VectorNode, info: PointerInfo): PointHit | null {
  const tolerance = POINT_HIT_PX / useEditorStore.getState().camera.zoom;
  const { selected } = usePointEditStore.getState();
  return hitPoint(node.paths, selected, toLocal(node, info.page), tolerance);
}

function dragSession(node: VectorNode, hit: PointHit, start: PointerInfo): ToolSession {
  let paths: readonly VectorPath[] | null = null;
  const pathsAt = (info: PointerInfo) => {
    const local = toLocal(node, info.page);
    return hit.kind === 'point'
      ? movePoint(node.paths, hit.ref, local)
      : moveHandle(node.paths, hit.ref, hit.side, local);
  };
  return {
    move(info) {
      if (!hasDragged(start.screen, info.screen)) return;
      paths = pathsAt(info);
      showPreview(previewNodeChanges(currentDocument(), changesFor(node, paths)));
    },
    end() {
      showPreview(null);
      if (paths)
        runCommand(updateNodesCommand(messages.commands.editPoints, changesFor(node, paths)));
    },
    cancel() {
      showPreview(null);
    },
  };
}

/**
 * Handles a press while a layer is open for point editing. Returns `undefined` when the
 * press missed the layer's points, after ending editing, so the move tool handles it.
 */
export function pressPointEdit(info: PointerInfo): ToolSession | null | undefined {
  const node = editedVector();
  if (!node) {
    usePointEditStore.getState().stop();
    return undefined;
  }
  const hit = hitAt(node, info);
  if (!hit) {
    usePointEditStore.getState().stop();
    return undefined;
  }
  usePointEditStore.getState().select(hit.ref);
  return dragSession(node, hit, info);
}

/**
 * Opens the single selected layer for editing: text for typing, a vector for point
 * editing. Used by double-click and Enter.
 */
export function startPointEditing(at?: Point): boolean {
  const [id, ...others] = useEditorStore.getState().selectedIds;
  const node = id ? currentDocument().nodes[id] : undefined;
  if (others.length > 0 || !node || node.locked) return false;
  if (node.type === 'text') {
    startTextEditing(node, false);
    return true;
  }
  if (node.type === 'frame' && node.boardTable) {
    editHolderText(cellAt(currentDocument(), node, at));
    return true;
  }
  if (isTextHolder(node)) {
    editHolderText(node.id);
    return true;
  }
  if (node.type !== 'vector') return false;
  if (usePointEditStore.getState().layerId === node.id) return true;
  useEditorStore.getState().setTool('move');
  usePointEditStore.getState().start(node.id);
  return true;
}

/** Deletes the selected point of the layer being edited. */
export function deleteSelectedPoint(): void {
  const node = editedVector();
  const { selected, select } = usePointEditStore.getState();
  if (!node || !selected) return;
  const paths = deletePoint(node.paths, selected);
  if (!paths) return;
  select(null);
  runCommand(updateNodesCommand(messages.commands.deletePoint, changesFor(node, paths)));
}
