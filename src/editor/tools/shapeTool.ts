// Frame (F) and rectangle (R) tools: drag to draw, or click for a 100 × 100 layer. Shift
// draws a square, Alt draws from the center. A layer drawn inside a frame on the page goes
// into that frame. Afterwards the new layer is selected and the move tool is back.
import { createId } from '../../document/createId';
import { insertNodesCommand } from '../../document/commands/insertNodes';
import { applyToPoint, invert, type Point } from '../../document/geometry/matrix';
import { pageMatrix } from '../../document/geometry/nodeTransform';
import { createFrame, createRectangle, type NodePlacement } from '../../document/nodes/createNode';
import type { DxhNode } from '../../document/nodes/nodeTypes';
import { messages } from '../../ui/messages';
import { useEditorStore } from '../editorStore';
import {
  currentDocument,
  currentPageId,
  runCommand,
  showPreview,
  syncedScene,
} from './editorContext';
import { hasDragged, type PointerInfo, type Tool, type ToolSession } from './toolTypes';

export const CLICK_SHAPE_SIZE = 100;
type ShapeKind = 'frame' | 'rectangle';

/** The frame on the page under the point, if any: new layers go inside it. */
function parentFrameAt(point: Point): DxhNode | null {
  const document = currentDocument();
  const scene = syncedScene();
  const hits = scene.query({ x: point.x, y: point.y, width: 0, height: 0 }).reverse();
  const frame = hits.find(
    (item) =>
      item.node.type === 'frame' && item.node.parentId === currentPageId() && !item.node.locked,
  );
  return frame ? (document.nodes[frame.node.id] ?? null) : null;
}

function snapPoint(point: Point): Point {
  return useEditorStore.getState().view.snapToPixels
    ? { x: Math.round(point.x), y: Math.round(point.y) }
    : point;
}

function boxFrom(start: Point, current: Point, info: PointerInfo) {
  let width = current.x - start.x;
  let height = current.y - start.y;
  if (info.shiftKey) {
    const side = Math.max(Math.abs(width), Math.abs(height));
    width = side * Math.sign(width || 1);
    height = side * Math.sign(height || 1);
  }
  const x = info.altKey ? start.x - width : start.x;
  const y = info.altKey ? start.y - height : start.y;
  const right = start.x + width;
  const bottom = start.y + height;
  return {
    x: Math.min(x, right),
    y: Math.min(y, bottom),
    width: Math.abs(right - x),
    height: Math.abs(bottom - y),
  };
}

function placementIn(
  parent: DxhNode | null,
  box: { x: number; y: number; width: number; height: number },
): NodePlacement {
  if (!parent) return { parentId: currentPageId(), ...box };
  const local = applyToPoint(invert(pageMatrix(currentDocument(), parent)), box);
  return { parentId: parent.id, x: local.x, y: local.y, width: box.width, height: box.height };
}

function createShape(kind: ShapeKind, placement: NodePlacement): DxhNode {
  return kind === 'frame' ? createFrame(placement) : createRectangle(placement);
}

function startShapeSession(kind: ShapeKind, start: PointerInfo): ToolSession {
  const origin = snapPoint(start.page);
  const parent = parentFrameAt(origin);
  const id = createId('node');
  let node: DxhNode | null = null;
  const build = (info: PointerInfo): DxhNode => ({
    ...createShape(kind, placementIn(parent, boxFrom(origin, snapPoint(info.page), info))),
    id,
  });
  const finish = (created: DxhNode) => {
    runCommand(insertNodesCommand(messages.commands.addLayer(created.name), [created]));
    const editor = useEditorStore.getState();
    editor.select([created.id]);
    editor.setTool('move');
  };
  return {
    move(info) {
      if (!node && !hasDragged(start.screen, info.screen)) return;
      node = build(info);
      showPreview(insertNodesCommand('', [node]).do(currentDocument()));
    },
    end() {
      if (node) {
        finish(node);
        return;
      }
      const half = CLICK_SHAPE_SIZE / 2;
      const box = {
        x: origin.x - half,
        y: origin.y - half,
        width: CLICK_SHAPE_SIZE,
        height: CLICK_SHAPE_SIZE,
      };
      finish(createShape(kind, placementIn(parent, box)));
    },
    cancel() {
      showPreview(null);
    },
  };
}

export function shapeTool(kind: ShapeKind): Tool {
  return {
    hover: () => 'crosshair',
    press: (info) => startShapeSession(kind, info),
  };
}
