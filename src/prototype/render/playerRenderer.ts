// Draws the presentation: the device outline, the current screen inside it, then each
// overlay (with the dimmed background it asks for), using the same drawing code as the
// canvas. It keeps its own scene index and WebGL context, and draws on demand, at most
// once per animation frame. Highlighted layers (after a click on nothing) are tinted.
// During a transition it draws the view being left and the one arriving, moved and faded
// frame by frame, then tells the player the transition is over.
import type { CanvasKit, Paint, Surface } from 'canvaskit-wasm';
import type { DxhDocument } from '../../document/documentModel';
import type { Rect } from '../../document/geometry/rect';
import type { NodeId } from '../../document/nodes/nodeTypes';
import { createGpuContext, type CanvasSize, type GpuContext } from '../../render/canvasRenderer';
import { drawContent } from '../../render/draw/drawContent';
import { ImageCache } from '../../render/draw/imageCache';
import { setPaintColor } from '../../render/draw/paintColor';
import { ShapePaths } from '../../render/draw/shapePath';
import { SceneIndex } from '../../render/scene/sceneIndex';
import { ease } from '../animation/easing';
import type { TransitionLayers } from '../animation/transitionLayers';
import { transitionMotion, type LayerMotion } from '../animation/transitionMotion';
import type { OverlaySettings, Transition } from '../model/reactionTypes';
import type { PlayerFrames } from '../player/playerFrames';
import { placedRect, type Placement, type PlayerLayout } from '../player/playerLayout';
import { drawDeviceFrame, screenClip } from './deviceFrame';
import { SmartAnimateScenes } from './smartAnimateScenes';
import { isInsideFrame } from '../player/playerHitTest';

const HINT_COLOR = '#0e9f9a';
const HINT_ALPHA = 0.35;
const SCROLL_BAR_COLOR = '#000000';
const SCROLL_BAR_ALPHA = 0.35;

export interface PlayerRenderInput {
  readonly document: DxhDocument;
  readonly pageId: string;
  readonly layout: PlayerLayout;
  /** Each overlay placement's background, in the same order as the overlays. */
  readonly overlayBackgrounds: readonly OverlaySettings['background'][];
  readonly hints: readonly NodeId[];
  readonly backgroundColor: string;
  readonly animation: PlayerTransitionInput | null;
  /** Scroll bar thumbs, in CSS pixels. */
  readonly scrollBars: readonly Rect[];
}

/** A change of view being animated: the view it came from and how it moves. */
export interface PlayerTransitionInput {
  readonly from: PlayerFrames;
  readonly layers: TransitionLayers;
  readonly transition: Transition;
  /** performance.now() when it started. */
  readonly startedAt: number;
  readonly onFinish: () => void;
}

const NO_MOTION: LayerMotion = { dx: 0, dy: 0, alpha: 1, onTop: false };

export class PlayerRenderer {
  private surface: Surface | null = null;
  private input: PlayerRenderInput | null = null;
  private frameRequest: number | null = null;
  private size: CanvasSize = { cssWidth: 1, cssHeight: 1, pixelRatio: 1 };
  private readonly gpu: GpuContext | null;
  private readonly paint: Paint;
  private readonly layerPaint: Paint;
  private finished: PlayerTransitionInput | null = null;
  private readonly paths: ShapePaths;
  private readonly images: ImageCache;
  readonly scene = new SceneIndex();
  private readonly smart = new SmartAnimateScenes();

  constructor(
    private readonly canvasKit: CanvasKit,
    private readonly canvas: HTMLCanvasElement,
  ) {
    this.gpu = createGpuContext(canvasKit, canvas);
    this.paint = new canvasKit.Paint();
    this.paint.setAntiAlias(true);
    this.layerPaint = new canvasKit.Paint();
    this.paths = new ShapePaths(canvasKit);
    this.images = new ImageCache(canvasKit);
  }

  resize(size: CanvasSize): void {
    this.size = size;
    this.canvas.width = Math.max(1, Math.round(size.cssWidth * size.pixelRatio));
    this.canvas.height = Math.max(1, Math.round(size.cssHeight * size.pixelRatio));
    this.surface?.delete();
    this.surface = this.gpu
      ? this.canvasKit.MakeOnScreenGLSurface(
          this.gpu.grContext,
          this.canvas.width,
          this.canvas.height,
          this.canvasKit.ColorSpace.SRGB,
        )
      : this.canvasKit.MakeSWCanvasSurface(this.canvas);
    this.requestRender();
  }

  setInput(input: PlayerRenderInput): void {
    this.input = input;
    this.scene.sync(input.document, input.pageId);
    this.requestRender();
  }

  dispose(): void {
    if (this.frameRequest !== null) cancelAnimationFrame(this.frameRequest);
    this.frameRequest = null;
    this.surface?.delete();
    this.surface = null;
    this.paint.delete();
    this.layerPaint.delete();
    this.paths.dispose();
    this.images.dispose();
    if (!this.gpu) return;
    this.gpu.grContext.releaseResourcesAndAbandonContext();
    this.gpu.grContext.delete();
    this.canvasKit.deleteContext(this.gpu.handle);
  }

  private requestRender(): void {
    if (this.frameRequest !== null) return;
    this.frameRequest = requestAnimationFrame(() => {
      this.frameRequest = null;
      this.draw();
    });
  }

  private draw(): void {
    const { surface, input, canvasKit } = this;
    if (!surface || !input) return;
    const canvas = surface.getCanvas();
    canvas.clear(canvasKit.parseColorString(input.backgroundColor));
    canvas.save();
    canvas.scale(this.size.pixelRatio, this.size.pixelRatio);
    const { layout } = input;
    drawDeviceFrame(canvasKit, canvas, this.paint, layout.device);
    canvas.save();
    canvas.clipRRect(screenClip(canvasKit, layout.device), canvasKit.ClipOp.Intersect, true);
    if (input.animation) this.drawTransition(input, input.animation);
    else this.drawGroup(input, input, null, NO_MOTION, 1);
    for (const bar of input.scrollBars) this.drawScrollBar(bar);
    canvas.restore();
    canvas.restore();
    surface.flush();
  }

  /** One frame of a transition; asks for the next frame until it ends. */
  private drawTransition(input: PlayerRenderInput, animation: PlayerTransitionInput): void {
    const { transition, layers, from } = animation;
    const time = (performance.now() - animation.startedAt) / transition.durationMs;
    const progress = ease(transition.easing, time);
    const motion = transitionMotion(transition, input.layout.device, progress);
    this.drawGroup(input, input, layers.still, NO_MOTION, 1);
    if (transition.type === 'smart-animate' && this.drawSmart(input, animation, progress)) {
      this.continueTransition(animation, time);
      return;
    }
    const drawLeaving = () => {
      this.drawGroup(input, from, layers.leaving, motion.leaving, 1 - progress);
    };
    const drawArriving = () => {
      this.drawGroup(input, input, layers.arriving, motion.arriving, progress);
    };
    if (motion.leaving.onTop) {
      drawArriving();
      drawLeaving();
    } else {
      drawLeaving();
      drawArriving();
    }
    this.continueTransition(animation, time);
  }

  private continueTransition(animation: PlayerTransitionInput, time: number): void {
    if (time < 1) this.requestRender();
    else if (this.finished !== animation) {
      this.finished = animation;
      animation.onFinish();
    }
  }

  /**
   * Smart animate between the first frame leaving and the first arriving; other frames
   * dissolve. False when there is no such pair (an overlay only opening or closing).
   */
  private drawSmart(input: PlayerRenderInput, animation: PlayerTransitionInput, p: number) {
    const { layers, from } = animation;
    const [fromId, ...otherLeaving] = layers.leaving;
    const [toId, ...otherArriving] = layers.arriving;
    const target = input.layout.placements.find((placement) => placement.frameId === toId);
    const source = from.layout.placements.find((placement) => placement.frameId === fromId);
    if (!fromId || !toId || !target || !source) return false;
    this.smart.update(input.document, input.pageId, { fromId, toId }, animation, p);
    this.drawGroup(input, from, otherLeaving, { ...NO_MOTION, alpha: 1 - p }, 1 - p);
    this.drawPlacement(input, input.layout, target, this.smart.arriving);
    const leftovers = { ...source, origin: target.origin };
    this.drawPlacement(input, input.layout, leftovers, this.smart.leftovers);
    this.drawGroup(input, input, otherArriving, { ...NO_MOTION, alpha: p }, p);
    return true;
  }

  /** Draws the frames in `ids` (all when null), moved and faded as the motion says. */
  private drawGroup(
    input: PlayerRenderInput,
    frames: PlayerFrames,
    ids: readonly NodeId[] | null,
    motion: LayerMotion,
    backgroundAlpha: number,
  ): void {
    const canvas = this.surface?.getCanvas();
    if (!canvas) return;
    frames.layout.placements.forEach((placement, index) => {
      if (ids && !ids.includes(placement.frameId)) return;
      const background = index > 0 ? frames.overlayBackgrounds[index - 1] : null;
      if (background) {
        this.fillRect(input.layout.device, background.color, background.opacity * backgroundAlpha);
      }
      canvas.save();
      if (motion.alpha < 1) {
        this.layerPaint.setAlphaf(Math.max(0, motion.alpha));
        canvas.saveLayer(this.layerPaint);
      }
      canvas.translate(motion.dx, motion.dy);
      this.drawPlacement(input, frames.layout, placement);
      canvas.restore();
    });
  }

  private drawScrollBar(bar: Rect): void {
    const { canvasKit, paint } = this;
    paint.setStyle(canvasKit.PaintStyle.Fill);
    setPaintColor(canvasKit, paint, SCROLL_BAR_COLOR, SCROLL_BAR_ALPHA);
    const radius = Math.min(bar.width, bar.height) / 2;
    const rect = canvasKit.XYWHRect(bar.x, bar.y, bar.width, bar.height);
    this.surface?.getCanvas().drawRRect(canvasKit.RRectXY(rect, radius, radius), paint);
  }

  private fillRect(
    rect: { x: number; y: number; width: number; height: number },
    color: string,
    alpha: number,
  ) {
    const { canvasKit, paint } = this;
    paint.setStyle(canvasKit.PaintStyle.Fill);
    setPaintColor(canvasKit, paint, color, alpha);
    this.surface
      ?.getCanvas()
      .drawRect(canvasKit.XYWHRect(rect.x, rect.y, rect.width, rect.height), paint);
  }

  private drawPlacement(
    input: PlayerRenderInput,
    layout: PlayerLayout,
    placement: Placement,
    scene: SceneIndex = this.scene,
  ) {
    const canvas = this.surface?.getCanvas();
    if (!canvas) return;
    const rect = placedRect(layout, placement);
    canvas.save();
    canvas.clipRect(
      this.canvasKit.XYWHRect(rect.x, rect.y, rect.width, rect.height),
      this.canvasKit.ClipOp.Intersect,
      true,
    );
    canvas.translate(placement.origin.x, placement.origin.y);
    canvas.scale(layout.scale, layout.scale);
    canvas.translate(-placement.bounds.x, -placement.bounds.y);
    const context = {
      canvasKit: this.canvasKit,
      canvas,
      paint: this.paint,
      paths: this.paths,
      images: this.images,
      assets: input.document.assets,
    };
    drawContent(context, scene, placement.bounds);
    this.drawHints(input, placement);
    canvas.restore();
  }

  /** Tinted boxes over the placement's layers that have links. */
  private drawHints(input: PlayerRenderInput, placement: Placement): void {
    for (const id of input.hints) {
      const item = this.scene.get(id);
      if (!item || !isInsideFrame(input.document, id, placement.frameId)) continue;
      this.fillRect(item.bounds, HINT_COLOR, HINT_ALPHA);
    }
  }
}
