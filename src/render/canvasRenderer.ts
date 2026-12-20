// Draws the document onto a canvas with CanvasKit. The renderer only reads the scene it is
// given and never changes the document. It draws on demand (at most once per animation
// frame) instead of in a constant loop. It owns one WebGL context per canvas and releases
// it when disposed, so closed canvases don't stay in memory.
import type { CanvasKit, GrDirectContext, Surface, WebGLContextHandle } from 'canvaskit-wasm';

/** CanvasKit returns 0 when the browser refuses a WebGL context. */
const NO_WEBGL_CONTEXT = 0;

interface GpuContext {
  readonly handle: WebGLContextHandle;
  readonly grContext: GrDirectContext;
}

export interface CanvasScene {
  /** Canvas background as a CSS hex color, such as "#1e1e1e". */
  readonly backgroundColor: string;
}

export interface CanvasSize {
  readonly cssWidth: number;
  readonly cssHeight: number;
  readonly pixelRatio: number;
}

export class CanvasRenderer {
  private surface: Surface | null = null;
  private scene: CanvasScene | null = null;
  private frameRequest: number | null = null;
  private readonly gpu: GpuContext | null;

  constructor(
    private readonly canvasKit: CanvasKit,
    private readonly canvas: HTMLCanvasElement,
  ) {
    this.gpu = createGpuContext(canvasKit, canvas);
  }

  /** Matches the drawing buffer to the canvas size on screen, then redraws. */
  resize(size: CanvasSize): void {
    const width = Math.max(1, Math.round(size.cssWidth * size.pixelRatio));
    const height = Math.max(1, Math.round(size.cssHeight * size.pixelRatio));
    if (this.surface && this.canvas.width === width && this.canvas.height === height) return;
    this.canvas.width = width;
    this.canvas.height = height;
    this.replaceSurface();
    this.requestRender();
  }

  setScene(scene: CanvasScene): void {
    if (scene === this.scene) return;
    this.scene = scene;
    this.requestRender();
  }

  dispose(): void {
    if (this.frameRequest !== null) cancelAnimationFrame(this.frameRequest);
    this.frameRequest = null;
    this.surface?.delete();
    this.surface = null;
    if (!this.gpu) return;
    this.gpu.grContext.releaseResourcesAndAbandonContext();
    this.gpu.grContext.delete();
    this.canvasKit.deleteContext(this.gpu.handle);
  }

  private replaceSurface(): void {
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
  }

  private requestRender(): void {
    if (this.frameRequest !== null) return;
    this.frameRequest = requestAnimationFrame(() => {
      this.frameRequest = null;
      this.draw();
    });
  }

  private draw(): void {
    if (!this.surface || !this.scene) return;
    const canvas = this.surface.getCanvas();
    canvas.clear(this.canvasKit.parseColorString(this.scene.backgroundColor));
    this.surface.flush();
  }
}

/** Creates the WebGL context once; returns null so the renderer can draw in software. */
function createGpuContext(canvasKit: CanvasKit, canvas: HTMLCanvasElement): GpuContext | null {
  const handle = canvasKit.GetWebGLContext(canvas);
  if (handle === NO_WEBGL_CONTEXT) return null;
  const grContext = canvasKit.MakeWebGLContext(handle);
  if (grContext) return { handle, grContext };
  canvasKit.deleteContext(handle);
  return null;
}
