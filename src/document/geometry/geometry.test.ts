// Checks matrix math, rectangle helpers and where layers sit on the page.
import { sampleDesign } from '../../testing/sampleDesign';
import { applyToPoint, invert, multiply, rotation, translation, type Matrix } from './matrix';
import { localMatrix, pageBounds, pageIdOf, pageMatrix } from './nodeTransform';
import { expandRect, rectContainsPoint, rectFromPoints, rectsIntersect, unionRects } from './rect';

function expectMatrixClose(actual: Matrix, expected: Matrix): void {
  actual.forEach((value, index) => {
    expect(value).toBeCloseTo(expected[index] ?? Number.NaN);
  });
}

describe('matrix', () => {
  it('applies translation then rotation in the given order', () => {
    const matrix = multiply(translation(10, 0), rotation(90));
    const point = applyToPoint(matrix, { x: 1, y: 0 });
    expect(point.x).toBeCloseTo(10);
    expect(point.y).toBeCloseTo(1);
  });

  it('inverts a matrix so both together give the identity', () => {
    const matrix = multiply(translation(5, -3), rotation(30));
    expectMatrixClose(multiply(matrix, invert(matrix)), [1, 0, 0, 1, 0, 0]);
  });
});

describe('rect', () => {
  it('builds a box around points and joins boxes', () => {
    const box = rectFromPoints([
      { x: 3, y: 4 },
      { x: -1, y: 10 },
    ]);
    expect(box).toEqual({ x: -1, y: 4, width: 4, height: 6 });
    expect(unionRects([box, { x: 0, y: 0, width: 1, height: 1 }])).toEqual({
      x: -1,
      y: 0,
      width: 4,
      height: 10,
    });
    expect(unionRects([])).toBeNull();
  });

  it('tests overlap, containment and growth', () => {
    const box = { x: 0, y: 0, width: 10, height: 10 };
    expect(rectsIntersect(box, { x: 9, y: 9, width: 5, height: 5 })).toBe(true);
    expect(rectsIntersect(box, { x: 11, y: 0, width: 5, height: 5 })).toBe(false);
    expect(rectContainsPoint(box, { x: 10, y: 5 })).toBe(true);
    expect(expandRect(box, 2)).toEqual({ x: -2, y: -2, width: 14, height: 14 });
  });
});

describe('node transforms', () => {
  it('places a child relative to its frame', () => {
    const { document, inner, pageId } = sampleDesign();
    expect(pageBounds(document, inner)).toEqual({ x: 110, y: 120, width: 50, height: 50 });
    expect(pageIdOf(document, inner)).toBe(pageId);
  });

  it('rotates a layer around its center', () => {
    const { loose } = sampleDesign();
    const turned = { ...loose, rotation: 180 };
    const center = applyToPoint(localMatrix(turned), { x: 40, y: 20 });
    expect(center.x).toBeCloseTo(640);
    expect(center.y).toBeCloseTo(20);
  });

  it('moves children with their frame', () => {
    const { document, frame, inner } = sampleDesign();
    const moved = { ...document, nodes: { ...document.nodes, [frame.id]: { ...frame, x: 0 } } };
    expect(applyToPoint(pageMatrix(moved, inner), { x: 0, y: 0 }).x).toBeCloseTo(10);
  });
});
