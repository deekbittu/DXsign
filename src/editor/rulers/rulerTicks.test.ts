// Checks ruler spacing and the column bands of layout grids.
import { layoutBands } from '../../render/overlays/drawGrids';
import { MIN_LABEL_SPACING_PX, rulerMarks, rulerStep } from './rulerTicks';

describe('rulerStep', () => {
  it('keeps labels at least the minimum distance apart at any zoom', () => {
    for (const zoom of [0.02, 0.5, 1, 3, 64, 256]) {
      expect(rulerStep(zoom) * zoom).toBeGreaterThanOrEqual(MIN_LABEL_SPACING_PX);
    }
    expect(rulerStep(1)).toBe(100);
    expect(rulerStep(10)).toBe(10);
  });

  it('lists marks on multiples of the step', () => {
    expect(rulerMarks(-15, 25, 10)).toEqual([-10, 0, 10, 20]);
  });
});

describe('layoutBands', () => {
  it('splits a width into equal columns with gutters and margins', () => {
    expect(layoutBands(3, 10, 20, 240)).toEqual([
      [20, 60],
      [90, 60],
      [160, 60],
    ]);
  });

  it('returns no bands when they would not fit', () => {
    expect(layoutBands(4, 50, 50, 100)).toEqual([]);
  });
});
