// Dragging a selection handle. Works in the selection box's own coordinates, so rotated
// layers resize along their own sides. Edges snap to other layers and to whole pixels
// when the box is upright. Saved as one "Resize layers" step.
import {
  previewNodeChanges,
  updateNodesCommand,
  type NodeChanges,
} from '../../document/commands/updateNodes';
import { applyToPoint, invert, type Matrix, type Point } from '../../document/geometry/matrix';
import { parentPageMatrix } from '../../document/geometry/nodeTransform';
import type { NodeId } from '../../document/nodes/nodeTypes';
import { messages } from '../../ui/messages';
import { visiblePageRect } from '../camera/camera';
import { useEditorStore } from '../editorStore';
import type { HandleId, SelectionFrame } from '../selection/selectionFrame';
import { snapRect } from '../snapping/snapRect';
import { collectSnapTargets, snapThreshold } from '../snapping/snapTargets';
import type { EdgeKey, SnapGuide } from '../snapping/snapTypes';
import { currentDocument, runCommand, showPreview, syncedScene } from './editorContext';
import {
  mapIntoEdges,
  movesBottom,
  movesLeft,
  movesRight,
  movesTop,
  normalizeEdges,
  resizeEdges,
  type Edges,
} from './resizeGeometry';
import type { PointerInfo, ToolSession } from './toolTypes';

const HALF = 0.5;

function isUpright(matrix: Matrix): boolean {
  const [scaleX, skewY, skewX, scaleY] = matrix;
  return skewY === 0 && skewX === 0 && scaleX > 0 && scaleY > 0;
}

function snapEdges(
  handle: HandleId,
  edges: Edges,
  frame: SelectionFrame,
  targets: ReturnType<typeof collectSnapTargets>,
) {
  const { camera, view } = useEditorStore.getState();
  const [, , , , originX, originY] = frame.matrix;
  const page = {
    x: originX + edges.left,
    y: originY + edges.top,
    width: edges.right - edges.left,
    height: edges.bottom - edges.top,
  };
  const xEdges: EdgeKey[] = [
    ...(movesLeft(handle) ? ['min' as const] : []),
    ...(movesRight(handle) ? ['max' as const] : []),
  ];
  const yEdges: EdgeKey[] = [
    ...(movesTop(handle) ? ['min' as const] : []),
    ...(movesBottom(handle) ? ['max' as const] : []),
  ];
  const snap = snapRect(page, targets, { x: xEdges, y: yEdges }, snapThreshold(camera.zoom));
  const shift = (value: number, origin: number, delta: number) => {
    const moved = value + delta;
    return view.snapToPixels ? Math.round(origin + moved) - origin : moved;
  };
  const snapped: Edges = {
    left: movesLeft(handle) ? shift(edges.left, originX, snap.deltaX) : edges.left,
    right: movesRight(handle) ? shift(edges.right, originX, snap.deltaX) : edges.right,
    top: movesTop(handle) ? shift(edges.top, originY, snap.deltaY) : edges.top,
    bottom: movesBottom(handle) ? shift(edges.bottom, originY, snap.deltaY) : edges.bottom,
  };
  return { edges: snapped, guides: snap.guides };
}

/** What each layer needs for resizing, measured once when the drag starts. */
interface LayerStart {
  readonly id: NodeId;
  readonly width: number;
  readonly height: number;
  /** Layer center in the selection box's own coordinates. */
  readonly centerInFrame: Point;
  /** Page-to-parent matrix, to store the result in the parent's coordinates. */
  readonly pageToParent: Matrix;
}

function measureLayers(ids: readonly NodeId[], frame: SelectionFrame): LayerStart[] {
  const document = currentDocument();
  const scene = syncedScene();
  const inverseFrame = invert(frame.matrix);
  return ids.flatMap((id) => {
    const item = scene.get(id);
    if (!item) return [];
    const { width, height } = item.node;
    const center = applyToPoint(item.matrix, { x: width * HALF, y: height * HALF });
    return [
      {
        id,
        width,
        height,
        centerInFrame: applyToPoint(inverseFrame, center),
        pageToParent: invert(parentPageMatrix(document, item.node)),
      },
    ];
  });
}

function changesFor(
  layers: readonly LayerStart[],
  frame: SelectionFrame,
  edges: Edges,
): NodeChanges {
  const result: Record<
    NodeId,
    Partial<{ x: number; y: number; width: number; height: number }>
  > = {};
  const scaleX = frame.width === 0 ? 1 : (edges.right - edges.left) / frame.width;
  const scaleY = frame.height === 0 ? 1 : (edges.bottom - edges.top) / frame.height;
  const isSingle = layers.length === 1;
  for (const layer of layers) {
    const centerOnPage = applyToPoint(
      frame.matrix,
      mapIntoEdges(layer.centerInFrame, frame.width, frame.height, edges),
    );
    const center = applyToPoint(layer.pageToParent, centerOnPage);
    const width = isSingle ? edges.right - edges.left : layer.width * scaleX;
    const height = isSingle ? edges.bottom - edges.top : layer.height * scaleY;
    result[layer.id] = { x: center.x - width * HALF, y: center.y - height * HALF, width, height };
  }
  return result;
}

export function startResizeSession(
  ids: readonly NodeId[],
  frame: SelectionFrame,
  handle: HandleId,
): ToolSession {
  const document = currentDocument();
  const scene = syncedScene();
  const { camera, viewport } = useEditorStore.getState();
  const targets = collectSnapTargets(document, scene, ids, visiblePageRect(camera, viewport));
  const inverseFrame = invert(frame.matrix);
  const layers = measureLayers(ids, frame);
  let changes: NodeChanges | null = null;
  const setGuides = (guides: readonly SnapGuide[]) => {
    useEditorStore.getState().setGuides(guides);
  };

  return {
    move(info: PointerInfo) {
      const pointer = applyToPoint(inverseFrame, info.page);
      let edges = resizeEdges(frame.width, frame.height, handle, pointer, {
        keepRatio: info.shiftKey,
        fromCenter: info.altKey,
      });
      let guides: readonly SnapGuide[] = [];
      if (isUpright(frame.matrix) && !info.shiftKey)
        ({ edges, guides } = snapEdges(handle, edges, frame, targets));
      changes = changesFor(layers, frame, normalizeEdges(edges));
      setGuides(guides);
      showPreview(previewNodeChanges(document, changes));
    },
    end() {
      setGuides([]);
      if (changes) runCommand(updateNodesCommand(messages.commands.resizeLayers, changes));
      else showPreview(null);
    },
    cancel() {
      setGuides([]);
      showPreview(null);
    },
  };
}
