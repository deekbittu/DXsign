// Checks smart guides: a box snaps to the nearest edge or center within the distance,
// and the guide line spans both boxes.
import { snapRect } from './snapRect';
import { ALL_EDGES } from './snapTypes';

const target = { x: 0, y: 0, width: 100, height: 100 };

describe('snapRect', () => {
  it('snaps a left edge to a right edge and draws a guide across both boxes', () => {
    const result = snapRect(
      { x: 103, y: 200, width: 50, height: 50 },
      { rects: [target] },
      ALL_EDGES,
      5,
    );
    expect(result.deltaX).toBe(-3);
    expect(result.deltaY).toBe(0);
    expect(result.guides).toEqual([{ axis: 'x', position: 100, from: 0, to: 250 }]);
  });

  it('lines up centers', () => {
    const result = snapRect(
      { x: 24, y: 300, width: 50, height: 10 },
      { rects: [target] },
      ALL_EDGES,
      2,
    );
    expect(result.deltaX).toBe(1);
  });

  it('does nothing when every edge is too far away', () => {
    const result = snapRect(
      { x: 300, y: 300, width: 10, height: 10 },
      { rects: [target] },
      ALL_EDGES,
      5,
    );
    expect(result).toEqual({ deltaX: 0, deltaY: 0, guides: [] });
  });
});
