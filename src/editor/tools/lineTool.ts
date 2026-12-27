// Line (L) and arrow (Shift+L) tools: drag from start to end. Shift keeps the angle to
// steps of 45°. A click without dragging draws a 100-pixel line to the right. A line is
// stored as a box of height 0 rotated to its angle, so it moves and rotates like any layer.
import { createId } from '../../document/createId';
import { insertNodesCommand } from '../../document/commands/insertNodes';
import { createLine } from '../../document/nodes/createNode';
import type { Point } from '../../document/geometry/matrix';
import type { LineNode } from '../../document/nodes/nodeTypes';
import { currentDocument, showPreview } from './editorContext';
import { CLICK_SHAPE_SIZE, finishShape, parentFrameAt, placementIn, snapPoint } from './shapeTool';
import { hasDragged, type PointerInfo, type Tool, type ToolSession } from './toolTypes';

const HALF = 0.5;
const DEGREES_PER_HALF_TURN = 180;
const ANGLE_STEP_DEGREES = 45;

/** The end point, moved so the line's angle is a multiple of 45° when Shift is held. */
export function constrainEnd(start: Point, end: Point, keepAngle: boolean): Point {
  if (!keepAngle) return end;
  const length = Math.hypot(end.x - start.x, end.y - start.y);
  const step = (ANGLE_STEP_DEGREES * Math.PI) / DEGREES_PER_HALF_TURN;
  const angle = Math.round(Math.atan2(end.y - start.y, end.x - start.x) / step) * step;
  return { x: start.x + length * Math.cos(angle), y: start.y + length * Math.sin(angle) };
}

/** Box, rotation and length of a line between two page points. */
export function lineBox(start: Point, end: Point) {
  const length = Math.hypot(end.x - start.x, end.y - start.y);
  const centerX = (start.x + end.x) * HALF;
  const centerY = (start.y + end.y) * HALF;
  const rotation = (Math.atan2(end.y - start.y, end.x - start.x) * DEGREES_PER_HALF_TURN) / Math.PI;
  return { x: centerX - length * HALF, y: centerY, width: length, height: 0, rotation };
}

function buildLine(id: string, start: Point, end: Point, withArrow: boolean): LineNode {
  const { rotation, ...box } = lineBox(start, end);
  const placement = placementIn(parentFrameAt(start), box);
  return { ...createLine(placement, withArrow), id, rotation };
}

function startLineSession(withArrow: boolean, start: PointerInfo): ToolSession {
  const origin = snapPoint(start.page);
  const id = createId('node');
  let line: LineNode | null = null;
  return {
    move(info) {
      if (!line && !hasDragged(start.screen, info.screen)) return;
      line = buildLine(
        id,
        origin,
        constrainEnd(origin, snapPoint(info.page), info.shiftKey),
        withArrow,
      );
      showPreview(insertNodesCommand('', [line]).do(currentDocument()));
    },
    end() {
      const end = { x: origin.x + CLICK_SHAPE_SIZE, y: origin.y };
      finishShape(line ?? buildLine(id, origin, end, withArrow));
    },
    cancel() {
      showPreview(null);
    },
  };
}

export function lineTool(withArrow: boolean): Tool {
  return {
    hover: () => 'crosshair',
    press: (info) => startLineSession(withArrow, info),
  };
}
