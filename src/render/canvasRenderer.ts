// Draws the page with CanvasKit. The renderer only reads what it is given and never changes
// the document. The design is kept in an offscreen image: when only part of the page
// changed, only that part is redrawn (dirty rectangles). A pan moves the old image and
// draws only the edges that came into view; a zoom redraws the visible area. Editor marks
// are drawn fresh on top each frame. It draws on demand (at most once per animation
// frame) and owns one WebGL context, released on dispose.
import type {
  CanvasKit,
  Font,
  GrDirectContext,
  Paint,
  Surface,
  Typeface,
  WebGLContextHandle,
} from 'canvaskit-wasm';
import type { DxhDocument } from '../document/documentModel';
import { expandRect, rectCorners, rectFromPoints, type Rect } from '../document/geometry/rect';
import { pageToScreen, visiblePageRect, type Camera } from '../editor/camera/camera';
import { planContentUpdate, type ContentView } from './contentPlan';
import { drawContent } from './draw/drawContent';
import { clearTextLayouts } from './text/textLayout';
import { ImageCache } from './draw/imageCache';
import { ShapePaths } from './draw/shapePath';
import { drawOverlays } from './overlays/drawOverlays';
import type { OverlayState } from './overlays/overlayTypes';
import { LABEL_FONT_SIZE } from './overlays/screenPainter';
import { currentScene } from './scene/currentScene';

/** CanvasKit returns 0 when the browser refuses a WebGL context. */
const NO_WEBGL_CONTEXT = 0;
/** Extra screen pixels redrawn around a changed area, for anti-aliased edges. */
const DIRTY_MARGIN_PX = 2;

export interface GpuContext {
  readonly handle: WebGLContextHandle;
  readonly grContext: GrDirectContext;
}

export interface CanvasSize {
  readonly cssWidth: number;
  readonly cssHeight: number;
  readonly pixelRatio: number;
}

export interface RenderInput {
  readonly document: DxhDocument;
  readonly pageId: string;
  readonly camera: Camera;
  readonly backgroundColor: string;
  readonly overlay: OverlayState;
  /** Goes up when fonts are added; text is then laid out and drawn again. */
  readonly fontsVersion: number;
}

export class CanvasRenderer {
  private surface: Surface | null = null;
  private content: Surface | null = null;
  private contentView: ContentView | null = null;
  private input: RenderInput | null = null;
  private frameRequest: number | null = null;
  private size: CanvasSize = { cssWidth: 1, cssHeight: 1, pixelRatio: 1 };
  private readonly gpu: GpuContext | null;
  /** Kept apart from the overlay paint so stroke settings never leak into the design. */
  private readonly contentPaint: Paint;
  private readonly paint: Paint;
  private readonly font: Font;
  private readonly paths: ShapePaths;
  private readonly images: ImageCache;

  constructor(
    private readonly canvasKit: CanvasKit,
    private readonly canvas: HTMLCanvasElement,
    uiTypeface: Typeface,
  ) {
    this.gpu = createGpuContext(canvasKit, canvas);
    this.paint = new canvasKit.Paint();
    this.paint.setAntiAlias(true);
    this.contentPaint = new canvasKit.Paint();
    this.contentPaint.setAntiAlias(true);
    this.font = new canvasKit.Font(uiTypeface, LABEL_FONT_SIZE);
    this.paths = new ShapePaths(canvasKit);
    this.images = new ImageCache(canvasKit);
  }

  /** Matches the drawing buffer to the canvas size on screen, then redraws. */
  resize(size: CanvasSize): void {
    const width = Math.max(1, Math.round(size.cssWidth * size.pixelRatio));
    const height = Math.max(1, Math.round(size.cssHeight * size.pixelRatio));
    this.size = size;
    if (this.surface && this.canvas.width === width && this.canvas.height === height) return;
    this.canvas.width = width;
    this.canvas.height = height;
    this.replaceSurfaces();
    this.requestRender();
  }

  setInput(input: RenderInput): void {
    if (input === this.input) return;
    if (this.input && this.input.fontsVersion !== input.fontsVersion) {
      clearTextLayouts();
      currentScene.clear();
    }
    this.input = input;
    this.requestRender();
  }

  dispose(): void {
    if (this.frameRequest !== null) cancelAnimationFrame(this.frameRequest);
    this.frameRequest = null;
    this.content?.delete();
    this.content = null;
    this.surface?.delete();
    this.surface = null;
    this.paint.delete();
    this.contentPaint.delete();
    this.font.delete();
    this.paths.dispose();
    this.images.dispose();
    currentScene.clear();
    if (!this.gpu) return;
    this.gpu.grContext.releaseResourcesAndAbandonContext();
    this.gpu.grContext.delete();
    this.canvasKit.deleteContext(this.gpu.handle);
  }

  private replaceSurfaces(): void {
    this.content?.delete();
    this.content = null;
    this.surface?.delete();
    this.surface = this.gpu
      ? this.canvasKit.MakeOnScreenGLSurface(
          this.gpu.grContext,
          this.canvas.width,
          this.canvas.height,
          this.canvasKit.ColorSpace.SRGB,
        )
      : this.canvasKit.MakeSWCanvasSurface(this.canvas);
    if (!this.surface) throw new Error('CanvasKit could not create a drawing surface');
    this.content = this.surface.makeSurface(this.surface.imageInfo());
    this.contentView = null;
  }

  private requestRender(): void {
    if (this.frameRequest !== null) return;
    this.frameRequest = requestAnimationFrame(() => {
      this.frameRequest = null;
      this.draw();
    });
  }

  private draw(): void {
    const { surface, content, input } = this;
    if (!surface || !content || !input) return;
    currentScene.sync(input.document, input.pageId);
    this.updateContent(content, input);
    const canvas = surface.getCanvas();
    const image = content.makeImageSnapshot();
    canvas.clear(this.canvasKit.TRANSPARENT);
    canvas.drawImage(image, 0, 0);
    image.delete();
    canvas.save();
    canvas.scale(this.size.pixelRatio, this.size.pixelRatio);
    const painter = {
      canvasKit: this.canvasKit,
      canvas,
      paint: this.paint,
      font: this.font,
      camera: input.camera,
    };
    const viewport = { width: this.size.cssWidth, height: this.size.cssHeight };
    drawOverlays(painter, currentScene, input.document, input.pageId, viewport, input.overlay);
    canvas.restore();
    surface.flush();
  }

  /** Redraws all of the design when the zoom changed; after a pan or edit, only some areas. */
  private updateContent(content: Surface, input: RenderInput): void {
    const view: ContentView = {
      camera: input.camera,
      backgroundColor: input.backgroundColor,
      ...this.size,
    };
    const plan = planContentUpdate(this.contentView, view, currentScene.takeChanges());
    this.contentView = view;
    if (plan.kind === 'full') {
      const viewport = { width: this.size.cssWidth, height: this.size.cssHeight };
      this.redrawArea(content, input, visiblePageRect(input.camera, viewport), false);
      return;
    }
    if (plan.shift) this.shiftContent(content, plan.shift, input.backgroundColor);
    for (const area of plan.areas) this.redrawArea(content, input, area, true);
  }

  /** Moves the current image by whole device pixels; the uncovered edges are redrawn next. */
  private shiftContent(content: Surface, shift: { x: number; y: number }, background: string) {
    const image = content.makeImageSnapshot();
    const canvas = content.getCanvas();
    canvas.clear(this.canvasKit.parseColorString(background));
    const { pixelRatio } = this.size;
    canvas.drawImage(image, Math.round(shift.x * pixelRatio), Math.round(shift.y * pixelRatio));
    image.delete();
  }

  private redrawArea(content: Surface, input: RenderInput, area: Rect, isPartial: boolean) {
    const { camera, backgroundColor } = input;
    const canvas = content.getCanvas();
    canvas.save();
    canvas.scale(this.size.pixelRatio, this.size.pixelRatio);
    if (isPartial)
      canvas.clipRect(this.toScreenRect(camera, area), this.canvasKit.ClipOp.Intersect, false);
    canvas.clear(this.canvasKit.parseColorString(backgroundColor));
    canvas.translate(camera.offsetX, camera.offsetY);
    canvas.scale(camera.zoom, camera.zoom);
    const drawArea = isPartial ? expandRect(area, DIRTY_MARGIN_PX / camera.zoom) : area;
    const context = {
      canvasKit: this.canvasKit,
      canvas,
      paint: this.contentPaint,
      paths: this.paths,
      images: this.images,
      assets: input.document.assets,
    };
    drawContent(context, currentScene, drawArea);
    canvas.restore();
  }

  private toScreenRect(camera: Camera, area: Rect): Float32Array {
    const screen = expandRect(
      rectFromPoints(rectCorners(area).map((point) => pageToScreen(camera, point))),
      DIRTY_MARGIN_PX,
    );
    return this.canvasKit.XYWHRect(
      Math.floor(screen.x),
      Math.floor(screen.y),
      Math.ceil(screen.width) + 1,
      Math.ceil(screen.height) + 1,
    );
  }
}

/** A WebGL context for CanvasKit, or null when the browser refuses one (the renderer then
 * draws in software). */
export function createGpuContext(
  canvasKit: CanvasKit,
  canvas: HTMLCanvasElement,
): GpuContext | null {
  const handle = canvasKit.GetWebGLContext(canvas);
  if (handle === NO_WEBGL_CONTEXT) return null;
  const grContext = canvasKit.MakeWebGLContext(handle);
  if (grContext) return { handle, grContext };
  canvasKit.deleteContext(handle);
  return null;
}
