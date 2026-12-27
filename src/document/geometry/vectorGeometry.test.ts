// Checks vector path geometry: reading CanvasKit's SVG text, writing it back, flattening
// curves for bounds and hit tests, and scaling.
import { flattenPath, parseSvgPath, pathsBounds, scalePaths, toSvgPath } from './vectorGeometry';

describe('vector geometry', () => {
  it('reads lines, curves and closed paths, merging a repeated first point', () => {
    const [square, curve] = parseSvgPath('M0 0L10 0L10 10L0 10L0 0Z M20 0Q30 10 40 0');
    expect(square).toMatchObject({ closed: true });
    expect(square?.points).toHaveLength(4);
    expect(curve?.closed).toBe(false);
    expect(curve?.points[0]?.handleOut?.x).toBeCloseTo(26.667, 2);
    expect(curve?.points[1]).toMatchObject({ x: 40, y: 0 });
  });

  it('writes paths that read back the same', () => {
    const paths = parseSvgPath('M0 0 L10 0 C 12 5 12 5 10 10 Z');
    expect(parseSvgPath(toSvgPath(paths))).toEqual(paths);
  });

  it('flattens curves for bounds and scales points with their handles', () => {
    const [arc] = parseSvgPath('M0 0 C 0 10 10 10 10 0');
    if (!arc) throw new Error('no path');
    expect(flattenPath(arc).length).toBeGreaterThan(2);
    const box = pathsBounds([arc]);
    expect(box?.height).toBeCloseTo(7.5);
    const [scaled] = scalePaths([arc], 2, 1);
    expect(scaled?.points[1]).toMatchObject({ x: 20, handleIn: { x: 20, y: 10 } });
  });
});
