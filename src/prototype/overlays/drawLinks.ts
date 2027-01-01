// Draws Prototype mode's marks over the design, in screen pixels: an arrow for every link
// on the page (the selected layers' links stronger), the dot on the selected layer that
// people drag to make a link, and the link being dragged with its target frame outlined.
// Arrows are drawn in two batches (faint and strong) so hundreds of them stay cheap.
import type { CanvasKit } from 'canvaskit-wasm';
import type { DxhDocument } from '../../document/documentModel';
import type { Point } from '../../document/geometry/matrix';
import type { NodeId } from '../../document/nodes/nodeTypes';
import type { OverlayColors } from '../../render/canvasColors';
import {
  drawPagePolygon,
  fillStyle,
  strokeStyle,
  toScreen,
  type ScreenPainter,
} from '../../render/overlays/screenPainter';
import type { SceneIndex } from '../../render/scene/sceneIndex';
import { rectCorners } from '../../document/geometry/rect';
import type { LinkDrag } from '../editing/prototypeMode';
import {
  documentLinks,
  linkEndPoint,
  linkHandlePoint,
  type PageLink,
} from '../editing/linkGeometry';

export const LINK_HANDLE_RADIUS_PX = 6;
const ARROW_HEAD_PX = 8;
const MIN_BEND_PX = 40;
const HALF = 0.5;
const FAINT_ALPHA = 0.45;
const STRONG_STROKE_PX = 2;
const FAINT_STROKE_PX = 1.5;
const TARGET_STROKE_PX = 2;

export interface PrototypeOverlay {
  readonly linkDrag: LinkDrag | null;
}

type Builder = InstanceType<CanvasKit['PathBuilder']>;

/** Adds a curve that leaves and arrives horizontally, and its arrow head at `to`. */
function addArrow(curves: Builder, heads: Builder, from: Point, to: Point) {
  const bend = Math.max(MIN_BEND_PX, Math.abs(to.x - from.x) * HALF);
  const end = to.x >= from.x ? -1 : 1;
  curves.moveTo(from.x, from.y).cubicTo(from.x + bend, from.y, to.x + end * bend, to.y, to.x, to.y);
  const back = to.x + end * ARROW_HEAD_PX;
  heads.addPolygon(
    [to.x, to.y, back, to.y - ARROW_HEAD_PX * HALF, back, to.y + ARROW_HEAD_PX * HALF],
    true,
  );
}

/** A set of arrows drawn together, in one stroke and one fill, to keep drawing cheap. */
class ArrowBatch {
  private readonly curves: Builder;
  private readonly heads: Builder;
  private isEmpty = true;

  constructor(private readonly painter: ScreenPainter) {
    this.curves = new painter.canvasKit.PathBuilder();
    this.heads = new painter.canvasKit.PathBuilder();
  }

  add(from: Point, to: Point) {
    addArrow(this.curves, this.heads, from, to);
    this.isEmpty = false;
  }

  draw(color: string, width: number, alpha: number) {
    const { painter } = this;
    const curves = this.curves.detachAndDelete();
    const heads = this.heads.detachAndDelete();
    if (!this.isEmpty) {
      strokeStyle(painter, color, width, alpha);
      painter.canvas.drawPath(curves, painter.paint);
      fillStyle(painter, color, alpha);
      painter.canvas.drawPath(heads, painter.paint);
    }
    curves.delete();
    heads.delete();
  }
}

function drawArrow(painter: ScreenPainter, from: Point, to: Point, color: string) {
  const batch = new ArrowBatch(painter);
  batch.add(from, to);
  batch.draw(color, STRONG_STROKE_PX, 1);
}

let linkCache: { document: DxhDocument; links: readonly PageLink[] } | null = null;

/** The page's links, worked out again only when the document changes. */
function cachedLinks(document: DxhDocument): readonly PageLink[] {
  if (linkCache?.document !== document) linkCache = { document, links: documentLinks(document) };
  return linkCache.links;
}

function drawPageLinks(
  painter: ScreenPainter,
  document: DxhDocument,
  scene: SceneIndex,
  selected: ReadonlySet<NodeId>,
  colors: OverlayColors,
) {
  const faint = new ArrowBatch(painter);
  const strong = new ArrowBatch(painter);
  for (const link of cachedLinks(document)) {
    const start = linkHandlePoint(scene, link.fromId);
    const target = scene.get(link.toId);
    if (!start || !target) continue;
    const to = toScreen(painter, linkEndPoint(start, target.bounds));
    (selected.has(link.fromId) ? strong : faint).add(toScreen(painter, start), to);
  }
  faint.draw(colors.selection, FAINT_STROKE_PX, FAINT_ALPHA);
  strong.draw(colors.selection, STRONG_STROKE_PX, 1);
}

function drawHandle(painter: ScreenPainter, at: Point, colors: OverlayColors) {
  const center = toScreen(painter, at);
  fillStyle(painter, colors.handleFill);
  painter.canvas.drawCircle(center.x, center.y, LINK_HANDLE_RADIUS_PX, painter.paint);
  strokeStyle(painter, colors.selection, STRONG_STROKE_PX);
  painter.canvas.drawCircle(center.x, center.y, LINK_HANDLE_RADIUS_PX, painter.paint);
}

function drawDrag(
  painter: ScreenPainter,
  scene: SceneIndex,
  drag: LinkDrag,
  colors: OverlayColors,
) {
  const start = linkHandlePoint(scene, drag.fromId);
  if (!start) return;
  const target = drag.targetId ? scene.get(drag.targetId) : undefined;
  strokeStyle(painter, colors.selection, TARGET_STROKE_PX);
  if (target) drawPagePolygon(painter, rectCorners(target.bounds));
  const end = target ? linkEndPoint(start, target.bounds) : drag.pointer;
  drawArrow(painter, toScreen(painter, start), toScreen(painter, end), colors.selection);
  drawHandle(painter, start, colors);
}

export function drawPrototypeMarks(
  painter: ScreenPainter,
  document: DxhDocument,
  scene: SceneIndex,
  selectedIds: readonly NodeId[],
  { overlay, colors }: { overlay: PrototypeOverlay; colors: OverlayColors },
): void {
  drawPageLinks(painter, document, scene, new Set(selectedIds), colors);
  if (overlay.linkDrag) {
    drawDrag(painter, scene, overlay.linkDrag, colors);
    return;
  }
  const [only] = selectedIds;
  const handle = selectedIds.length === 1 && only ? linkHandlePoint(scene, only) : null;
  if (handle) drawHandle(painter, handle, colors);
}
