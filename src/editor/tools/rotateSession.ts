// Dragging just outside a corner of the selection rotates it around its center. Shift
// keeps the angle to steps of 15°. Saved as one "Rotate layers" step.
import {
  previewNodeChanges,
  updateNodesCommand,
  type NodeChanges,
} from '../../document/commands/updateNodes';
import {
  applyToPoint,
  invert,
  multiply,
  radiansToDegrees,
  rotation,
  translation,
  type Matrix,
  type Point,
} from '../../document/geometry/matrix';
import { parentPageMatrix } from '../../document/geometry/nodeTransform';
import type { NodeId } from '../../document/nodes/nodeTypes';
import { messages } from '../../ui/messages';
import { framePoint, type SelectionFrame } from '../selection/selectionFrame';
import { currentDocument, runCommand, showPreview, syncedScene } from './editorContext';
import type { PointerInfo, ToolSession } from './toolTypes';

export const ROTATION_SNAP_DEGREES = 15;
const HALF = 0.5;
const FULL_TURN = 360;
const HALF_TURN = 180;

/** Keeps an angle between -180° (exclusive) and 180°. */
export function normalizeDegrees(degrees: number): number {
  const wrapped = ((((degrees + HALF_TURN) % FULL_TURN) + FULL_TURN) % FULL_TURN) - HALF_TURN;
  return wrapped === -HALF_TURN ? HALF_TURN : wrapped;
}

function angleFrom(center: Point, point: Point): number {
  return radiansToDegrees(Math.atan2(point.y - center.y, point.x - center.x));
}

interface LayerStart {
  readonly id: NodeId;
  readonly width: number;
  readonly height: number;
  readonly rotation: number;
  readonly center: Point;
  readonly pageToParent: Matrix;
}

function measureLayers(ids: readonly NodeId[]): LayerStart[] {
  const document = currentDocument();
  const scene = syncedScene();
  return ids.flatMap((id) => {
    const item = scene.get(id);
    if (!item) return [];
    const { width, height } = item.node;
    return [
      {
        id,
        width,
        height,
        rotation: item.node.rotation,
        center: applyToPoint(item.matrix, { x: width * HALF, y: height * HALF }),
        pageToParent: invert(parentPageMatrix(document, item.node)),
      },
    ];
  });
}

function rotationChanges(layers: readonly LayerStart[], pivot: Point, turn: number): NodeChanges {
  const spin = multiply(
    translation(pivot.x, pivot.y),
    multiply(rotation(turn), translation(-pivot.x, -pivot.y)),
  );
  const result: Record<NodeId, { x: number; y: number; rotation: number }> = {};
  for (const layer of layers) {
    const center = applyToPoint(layer.pageToParent, applyToPoint(spin, layer.center));
    result[layer.id] = {
      x: center.x - layer.width * HALF,
      y: center.y - layer.height * HALF,
      rotation: normalizeDegrees(layer.rotation + turn),
    };
  }
  return result;
}

export function startRotateSession(
  ids: readonly NodeId[],
  frame: SelectionFrame,
  start: PointerInfo,
): ToolSession {
  const document = currentDocument();
  const pivot = framePoint(frame, HALF, HALF);
  const startAngle = angleFrom(pivot, start.page);
  const layers = measureLayers(ids);
  let changes: NodeChanges | null = null;

  return {
    move(info) {
      let turn = angleFrom(pivot, info.page) - startAngle;
      if (info.shiftKey) {
        const steps = Math.round((frame.rotation + turn) / ROTATION_SNAP_DEGREES);
        turn = steps * ROTATION_SNAP_DEGREES - frame.rotation;
      }
      changes = rotationChanges(layers, pivot, turn);
      showPreview(previewNodeChanges(document, changes));
    },
    end() {
      if (changes) runCommand(updateNodesCommand(messages.commands.rotateLayers, changes));
      else showPreview(null);
    },
    cancel() {
      showPreview(null);
    },
  };
}
