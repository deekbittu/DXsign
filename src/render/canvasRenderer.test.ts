// Checks that the renderer releases its WebGL context when disposed, so a closed canvas
// isn't kept in memory, and falls back to software drawing when WebGL is refused.
import type { CanvasKit, Typeface } from 'canvaskit-wasm';
import { CanvasRenderer } from './canvasRenderer';

const GL_HANDLE = 7;
const typeface = {} as unknown as Typeface;

function fakeCanvasKit(webglHandle: number) {
  const content = { delete: vi.fn() };
  const surface = {
    delete: vi.fn(),
    getCanvas: vi.fn(),
    flush: vi.fn(),
    imageInfo: vi.fn(() => ({})),
    makeSurface: vi.fn(() => content),
  };
  const grContext = { releaseResourcesAndAbandonContext: vi.fn(), delete: vi.fn() };
  const canvasKit = {
    GetWebGLContext: vi.fn(() => webglHandle),
    MakeWebGLContext: vi.fn(() => grContext),
    MakeOnScreenGLSurface: vi.fn(() => surface),
    MakeSWCanvasSurface: vi.fn(() => surface),
    deleteContext: vi.fn(),
    ColorSpace: { SRGB: {} },
    Paint: vi.fn(function Paint() {
      return { setAntiAlias: vi.fn(), delete: vi.fn() };
    }),
    Font: vi.fn(function Font() {
      return { delete: vi.fn() };
    }),
  };
  return { canvasKit, grContext, surface, content, asCanvasKit: canvasKit as unknown as CanvasKit };
}

const SIZE = { cssWidth: 200, cssHeight: 100, pixelRatio: 2 };

describe('CanvasRenderer', () => {
  it('draws with one WebGL context and releases it on dispose', () => {
    const fake = fakeCanvasKit(GL_HANDLE);
    const renderer = new CanvasRenderer(
      fake.asCanvasKit,
      document.createElement('canvas'),
      typeface,
    );
    renderer.resize(SIZE);
    renderer.resize({ ...SIZE, cssWidth: 300 });
    expect(fake.canvasKit.GetWebGLContext).toHaveBeenCalledTimes(1);
    expect(fake.canvasKit.MakeOnScreenGLSurface).toHaveBeenCalledWith(
      fake.grContext,
      600,
      200,
      fake.canvasKit.ColorSpace.SRGB,
    );

    renderer.dispose();
    expect(fake.surface.delete).toHaveBeenCalled();
    expect(fake.content.delete).toHaveBeenCalled();
    expect(fake.grContext.releaseResourcesAndAbandonContext).toHaveBeenCalled();
    expect(fake.canvasKit.deleteContext).toHaveBeenCalledWith(GL_HANDLE);
  });

  it('draws in software when the browser refuses WebGL', () => {
    const fake = fakeCanvasKit(0);
    const renderer = new CanvasRenderer(
      fake.asCanvasKit,
      document.createElement('canvas'),
      typeface,
    );
    renderer.resize(SIZE);
    expect(fake.canvasKit.MakeSWCanvasSurface).toHaveBeenCalled();
    renderer.dispose();
    expect(fake.canvasKit.deleteContext).not.toHaveBeenCalled();
  });
});
