// Checks that pencil strokes lose points that don't change their shape and get smooth
// handles through the points that are left.
import { simplifyPoints, smoothPoints } from './simplifyStroke';

describe('simplifyStroke', () => {
  it('drops points along a straight line but keeps corners', () => {
    const straight = [0, 1, 2, 3, 4].map((x) => ({ x, y: 0 }));
    expect(simplifyPoints(straight, 0.5)).toEqual([
      { x: 0, y: 0 },
      { x: 4, y: 0 },
    ]);
    const corner = [
      { x: 0, y: 0 },
      { x: 5, y: 0 },
      { x: 5, y: 5 },
    ];
    expect(simplifyPoints(corner, 0.5)).toHaveLength(3);
  });

  it('adds handles to inner points only', () => {
    const smooth = smoothPoints([
      { x: 0, y: 0 },
      { x: 6, y: 6 },
      { x: 12, y: 0 },
    ]);
    expect(smooth[0]?.handleOut).toBeUndefined();
    expect(smooth[1]).toMatchObject({ handleIn: { x: 4, y: 6 }, handleOut: { x: 8, y: 6 } });
  });
});
