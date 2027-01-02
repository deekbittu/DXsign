// Marker (M) and highlighter (Shift+M): drag on a board to draw freehand ink. Marker ink
// is a solid line; highlighter ink is wide, see-through and goes under everything else
// on the page, so it marks up notes without hiding them.
import { createId } from '../../document/createId';
import type { DxhDocument } from '../../document/documentModel';
import { editCommand } from '../../document/commands/editCommand';
import { insertNodesCommand } from '../../document/commands/insertNodes';
import { moveLayers } from '../../document/commands/layerCommands';
import type { Point } from '../../document/geometry/matrix';
import type { VectorNode } from '../../document/nodes/nodeTypes';
import { useEditorStore } from '../../editor/editorStore';
import { currentDocument, runCommand, showPreview } from '../../editor/tools/editorContext';
import type { PointerInfo, Tool, ToolSession } from '../../editor/tools/toolTypes';
import { vectorFromPagePaths } from '../../editor/vector/buildVector';
import { simplifyPoints, smoothPoints } from '../../editor/vector/simplifyStroke';
import { messages } from '../../ui/messages';
import type { InkBrush } from '../model/boardTypes';
import { useBoardStore } from '../editing/boardStore';

const SIMPLIFY_TOLERANCE_PX = 1.5;
const MARKER_WIDTH = 4;
const HIGHLIGHTER_WIDTH = 16;
const HIGHLIGHTER_OPACITY = 0.5;

function styledInk(vector: VectorNode, brush: InkBrush): VectorNode {
  const board = useBoardStore.getState();
  const isMarker = brush === 'marker';
  const [stroke] = vector.strokes;
  if (!stroke) return vector;
  return {
    ...vector,
    name: isMarker ? messages.whiteboard.markerName : messages.whiteboard.highlighterName,
    opacity: isMarker ? 1 : HIGHLIGHTER_OPACITY,
    strokes: [
      {
        ...stroke,
        weight: isMarker ? MARKER_WIDTH : HIGHLIGHTER_WIDTH,
        color: isMarker ? board.markerColor : board.highlighterColor,
      },
    ],
    ink: { brush },
  };
}

/** The document with highlighter ink moved to the back of its parent. */
function sendToBack(document: DxhDocument, vector: VectorNode): DxhDocument {
  return moveLayers(document, [vector.id], vector.parentId, 0);
}

function startInkSession(start: PointerInfo, brush: InkBrush): ToolSession {
  const id = createId('node');
  const drawn: Point[] = [start.page];
  const inkOf = (points: readonly Point[], smooth: boolean) => {
    const tolerance = SIMPLIFY_TOLERANCE_PX / useEditorStore.getState().camera.zoom;
    const simple = smooth ? smoothPoints(simplifyPoints(points, tolerance)) : points;
    const vector = vectorFromPagePaths([{ points: simple, closed: false }], id);
    return vector ? styledInk(vector, brush) : null;
  };
  const insert = (label: string, vector: VectorNode) =>
    brush === 'marker'
      ? insertNodesCommand(label, [vector])
      : editCommand(label, (document) =>
          sendToBack(insertNodesCommand(label, [vector]).do(document), vector),
        );
  return {
    move(info) {
      drawn.push(info.page);
      const vector = inkOf(drawn, false);
      if (vector) showPreview(insert('', vector).do(currentDocument()));
    },
    end() {
      showPreview(null);
      const vector = drawn.length > 1 ? inkOf(drawn, true) : null;
      if (!vector) return;
      const label =
        brush === 'marker' ? messages.commands.drawInk : messages.commands.drawHighlight;
      runCommand(insert(label, vector));
    },
    cancel() {
      showPreview(null);
    },
  };
}

export const markerTool: Tool = {
  hover: () => 'crosshair',
  press: (start) => startInkSession(start, 'marker'),
};

export const highlighterTool: Tool = {
  hover: () => 'crosshair',
  press: (start) => startInkSession(start, 'highlighter'),
};
