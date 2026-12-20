// Checks the camera math: converting between screen and page, zooming around a point,
// fitting a box, and the zoom limits.
import {
  clampZoom,
  fitRect,
  MAX_ZOOM,
  MIN_ZOOM,
  pageToScreen,
  screenToPage,
  visiblePageRect,
  zoomAt,
  zoomPercent,
} from './camera';

describe('camera', () => {
  const camera = { offsetX: 100, offsetY: 50, zoom: 2 };

  it('converts screen points to page points and back', () => {
    const page = screenToPage(camera, { x: 300, y: 250 });
    expect(page).toEqual({ x: 100, y: 100 });
    expect(pageToScreen(camera, page)).toEqual({ x: 300, y: 250 });
  });

  it('keeps the point under the pointer still while zooming', () => {
    const anchor = { x: 400, y: 300 };
    const before = screenToPage(camera, anchor);
    const zoomed = zoomAt(camera, 8, anchor);
    expect(screenToPage(zoomed, anchor)).toEqual(before);
    expect(zoomPercent(zoomed)).toBe(800);
  });

  it('keeps zoom between the limits', () => {
    expect(clampZoom(0)).toBe(MIN_ZOOM);
    expect(clampZoom(10_000)).toBe(MAX_ZOOM);
  });

  it('fits a box in the viewport without zooming past 100%', () => {
    const viewport = { width: 1000, height: 800 };
    const fitted = fitRect({ x: 0, y: 0, width: 100, height: 100 }, viewport);
    expect(fitted.zoom).toBe(1);
    const visible = visiblePageRect(fitted, viewport);
    expect(visible.x + visible.width / 2).toBeCloseTo(50);
    const large = fitRect({ x: 0, y: 0, width: 10_000, height: 100 }, viewport);
    expect(large.zoom).toBeLessThan(0.1);
  });
});
