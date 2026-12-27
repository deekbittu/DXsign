// Pencil tool (Shift+P): drag to draw freehand. The stroke is simplified and smoothed
// when the button is released, and becomes one vector layer.
import { createId } from '../../document/createId';
import { insertNodesCommand } from '../../document/commands/insertNodes';
import type { Point } from '../../document/geometry/matrix';
import { messages } from '../../ui/messages';
import { useEditorStore } from '../editorStore';
import { vectorFromPagePaths } from '../vector/buildVector';
import { simplifyPoints, smoothPoints } from '../vector/simplifyStroke';
import { currentDocument, runCommand, showPreview } from './editorContext';
import type { PointerInfo, Tool, ToolSession } from './toolTypes';

/** How far (in screen pixels) the smoothed line may stray from the drawn one. */
const SIMPLIFY_TOLERANCE_PX = 1.5;

function startPencilSession(start: PointerInfo): ToolSession {
  const id = createId('node');
  const drawn: Point[] = [start.page];
  const vectorOf = (points: readonly Point[], smooth: boolean) => {
    const tolerance = SIMPLIFY_TOLERANCE_PX / useEditorStore.getState().camera.zoom;
    const simple = smooth ? smoothPoints(simplifyPoints(points, tolerance)) : points;
    return vectorFromPagePaths([{ points: simple, closed: false }], id);
  };
  return {
    move(info) {
      drawn.push(info.page);
      const vector = vectorOf(drawn, false);
      if (vector) showPreview(insertNodesCommand('', [vector]).do(currentDocument()));
    },
    end() {
      showPreview(null);
      const vector = drawn.length > 1 ? vectorOf(drawn, true) : null;
      if (!vector) return;
      runCommand(insertNodesCommand(messages.commands.drawPath, [vector]));
      useEditorStore.getState().select([vector.id]);
    },
    cancel() {
      showPreview(null);
    },
  };
}

export const pencilTool: Tool = {
  hover: () => 'crosshair',
  press: startPencilSession,
};
