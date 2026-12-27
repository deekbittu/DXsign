// Pen tool (P): click to add corner points, drag to pull out curve handles. Clicking the
// first point closes the path; Enter, Escape or picking another tool finishes it open.
// The whole path becomes one layer and one undo step.
import { createId } from '../../document/createId';
import { insertNodesCommand } from '../../document/commands/insertNodes';
import type { Point } from '../../document/geometry/matrix';
import type { VectorPath, VectorPoint } from '../../document/nodes/nodeTypes';
import { messages } from '../../ui/messages';
import { useEditorStore } from '../editorStore';
import { usePenStore } from '../vector/penState';
import { vectorFromPagePaths } from '../vector/buildVector';
import { currentDocument, runCommand, showPreview } from './editorContext';
import { snapPoint } from './shapeTool';
import { hasDragged, type PointerInfo, type Tool, type ToolSession } from './toolTypes';

/** How close (in screen pixels) a click must be to the first point to close the path. */
const CLOSE_DISTANCE_PX = 8;

function preview(points: readonly VectorPoint[], closed: boolean, layerId: string): void {
  const vector = vectorFromPagePaths([{ points, closed }], layerId);
  showPreview(vector ? insertNodesCommand('', [vector]).do(currentDocument()) : null);
}

/** Ends the path being drawn and adds it as a layer (a path needs two points). */
export function finishPen(closed = false): void {
  const { points, layerId, clear } = usePenStore.getState();
  clear();
  showPreview(null);
  if (points.length < 2 || !layerId) return;
  const paths: VectorPath[] = [{ points, closed }];
  const vector = vectorFromPagePaths(paths, layerId);
  if (!vector) return;
  runCommand(insertNodesCommand(messages.commands.drawPath, [vector]));
  const editor = useEditorStore.getState();
  editor.select([vector.id]);
  editor.setTool('move');
}

function nearFirstPoint(info: PointerInfo): boolean {
  const first = usePenStore.getState().points[0];
  if (!first || usePenStore.getState().points.length < 2) return false;
  const zoom = useEditorStore.getState().camera.zoom;
  return Math.hypot(info.page.x - first.x, info.page.y - first.y) * zoom <= CLOSE_DISTANCE_PX;
}

function withHandles(point: Point, drag: Point): VectorPoint {
  const mirror = { x: 2 * point.x - drag.x, y: 2 * point.y - drag.y };
  return { x: point.x, y: point.y, handleOut: drag, handleIn: mirror };
}

function startPenSession(start: PointerInfo): ToolSession | null {
  if (nearFirstPoint(start)) {
    finishPen(true);
    return null;
  }
  const store = usePenStore.getState();
  const layerId = store.layerId ?? createId('node');
  const anchor = snapPoint(start.page);
  const before = store.points;
  let points: readonly VectorPoint[] = [...before, anchor];
  store.setPoints(points, layerId);
  preview(points, false, layerId);
  return {
    move(info) {
      if (!hasDragged(start.screen, info.screen)) return;
      points = [...before, withHandles(anchor, info.page)];
      usePenStore.getState().setPoints(points, layerId);
      preview(points, false, layerId);
    },
    end() {
      preview(points, false, layerId);
    },
    cancel() {
      finishPen();
    },
  };
}

export const penTool: Tool = {
  hover: () => 'crosshair',
  press: startPenSession,
};
