// Checks point editing helpers: picking points and handles, moving them, deleting points.
import type { VectorPath } from '../../document/nodes/nodeTypes';
import { deletePoint, hitPoint, moveHandle, movePoint } from './pointEditing';

const paths: VectorPath[] = [
  {
    closed: false,
    points: [
      { x: 0, y: 0 },
      { x: 10, y: 0, handleIn: { x: 8, y: -2 }, handleOut: { x: 12, y: 2 } },
      { x: 20, y: 0 },
    ],
  },
];

describe('point editing', () => {
  it('finds points, and handles of the selected point first', () => {
    expect(hitPoint(paths, null, { x: 19, y: 1 }, 2)).toEqual({
      kind: 'point',
      ref: { path: 0, point: 2 },
    });
    expect(hitPoint(paths, { path: 0, point: 1 }, { x: 12, y: 2 }, 1)).toMatchObject({
      kind: 'handle',
      side: 'handleOut',
    });
    expect(hitPoint(paths, null, { x: 5, y: 5 }, 1)).toBeNull();
  });

  it('moves a point with its handles, and mirrors a dragged handle', () => {
    const moved = movePoint(paths, { path: 0, point: 1 }, { x: 10, y: 5 });
    expect(moved[0]?.points[1]).toEqual({
      x: 10,
      y: 5,
      handleIn: { x: 8, y: 3 },
      handleOut: { x: 12, y: 7 },
    });
    const pulled = moveHandle(paths, { path: 0, point: 1 }, 'handleOut', { x: 15, y: 0 });
    expect(pulled[0]?.points[1]?.handleIn).toEqual({ x: 5, y: 0 });
  });

  it('deletes points but keeps at least two', () => {
    const shorter = deletePoint(paths, { path: 0, point: 1 });
    expect(shorter?.[0]?.points).toHaveLength(2);
    expect(shorter && deletePoint(shorter, { path: 0, point: 0 })).toBeNull();
  });
});
