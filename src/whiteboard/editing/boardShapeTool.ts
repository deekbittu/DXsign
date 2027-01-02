// Shape tool (R, boards only): drag to draw a shape with text, or click for a 160 × 160
// one; Shift keeps it square. The new shape opens for typing. Its outline is the kind
// picked last in the Shape section (a rectangle to begin with).
import { insertNodesCommand } from '../../document/commands/insertNodes';
import type { Point } from '../../document/geometry/matrix';
import { useEditorStore } from '../../editor/editorStore';
import {
  currentDocument,
  currentPageId,
  runCommand,
  showPreview,
} from '../../editor/tools/editorContext';
import { snapPoint } from '../../editor/tools/shapeTool';
import { hasDragged, type PointerInfo, type Tool } from '../../editor/tools/toolTypes';
import { messages } from '../../ui/messages';
import { BOARD_SHAPE_SIZE, createBoardShapeNodes } from '../shapes/boardShapes';
import { useBoardStore } from './boardStore';
import { editHolderText } from './holderEditing';

export function boxBetween(origin: Point, info: PointerInfo) {
  const end = snapPoint(info.page);
  let width = end.x - origin.x;
  let height = end.y - origin.y;
  if (info.shiftKey) {
    const side = Math.max(Math.abs(width), Math.abs(height));
    width = side * (Math.sign(width) || 1);
    height = side * (Math.sign(height) || 1);
  }
  return {
    x: Math.min(origin.x, origin.x + width),
    y: Math.min(origin.y, origin.y + height),
    width: Math.max(1, Math.abs(width)),
    height: Math.max(1, Math.abs(height)),
  };
}

function shapeNodes(box: { x: number; y: number; width: number; height: number }) {
  const { shapeKind, shapeColor } = useBoardStore.getState();
  return createBoardShapeNodes({ parentId: currentPageId(), ...box }, shapeKind, shapeColor);
}

export const boardShapeTool: Tool = {
  hover: () => 'crosshair',
  press(start) {
    const origin = snapPoint(start.page);
    let box: ReturnType<typeof boxBetween> | null = null;
    return {
      move(info) {
        if (!box && !hasDragged(start.screen, info.screen)) return;
        box = boxBetween(origin, info);
        showPreview(insertNodesCommand('', shapeNodes(box)).do(currentDocument()));
      },
      end() {
        const half = BOARD_SHAPE_SIZE / 2;
        const placed = box ?? {
          x: origin.x - half,
          y: origin.y - half,
          width: BOARD_SHAPE_SIZE,
          height: BOARD_SHAPE_SIZE,
        };
        const nodes = shapeNodes(placed);
        runCommand(insertNodesCommand(messages.commands.addShape, nodes));
        useEditorStore.getState().setTool('move');
        if (nodes[0]) editHolderText(nodes[0].id);
      },
      cancel() {
        showPreview(null);
      },
    };
  },
};
