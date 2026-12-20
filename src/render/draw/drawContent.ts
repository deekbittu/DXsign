// Draws the layers that overlap an area of the page, back to front, clipped by the frames
// they sit in. Only layers from the spatial index's query are touched, so off-screen
// layers cost nothing.
import type { Canvas, CanvasKit, Paint } from 'canvaskit-wasm';
import { invert } from '../../document/geometry/matrix';
import type { Rect } from '../../document/geometry/rect';
import type { NodeId } from '../../document/nodes/nodeTypes';
import type { SceneIndex, SceneItem } from '../scene/sceneIndex';
import { drawItem, toSkMatrix } from './drawItem';

/** Clips to one frame. The clip stays until the matching restore. */
function openClip(canvasKit: CanvasKit, canvas: Canvas, frame: SceneItem): void {
  canvas.save();
  canvas.concat(toSkMatrix(frame.matrix));
  const frameRect = canvasKit.XYWHRect(0, 0, frame.node.width, frame.node.height);
  canvas.clipRect(frameRect, canvasKit.ClipOp.Intersect, true);
  canvas.concat(toSkMatrix(invert(frame.matrix)));
}

/** Opacity passed down from the frames around a layer. */
function inheritedOpacity(scene: SceneIndex, item: SceneItem): number {
  let opacity = 1;
  let parent = scene.get(item.node.parentId);
  while (parent) {
    opacity *= parent.node.opacity;
    parent = scene.get(parent.node.parentId);
  }
  return opacity;
}

/** How many of the open clips the layer shares, counted from the outermost. */
function sharedClipCount(open: readonly NodeId[], wanted: readonly NodeId[]): number {
  let count = 0;
  while (count < open.length && open[count] === wanted[count]) count += 1;
  return count;
}

/**
 * Layers come back to front, so a frame's children follow each other: a frame's clip is
 * opened once for all of them instead of once per layer.
 */
export function drawContent(
  canvasKit: CanvasKit,
  canvas: Canvas,
  paint: Paint,
  scene: SceneIndex,
  area: Rect,
): void {
  const openClips: NodeId[] = [];
  for (const item of scene.query(area)) {
    const shared = sharedClipCount(openClips, item.clipIds);
    for (; openClips.length > shared; openClips.pop()) canvas.restore();
    for (const clipId of item.clipIds.slice(shared)) {
      const frame = scene.get(clipId);
      if (frame) openClip(canvasKit, canvas, frame);
      else canvas.save();
      openClips.push(clipId);
    }
    drawItem(canvasKit, canvas, paint, item, inheritedOpacity(scene, item));
  }
  for (; openClips.length > 0; openClips.pop()) canvas.restore();
}
