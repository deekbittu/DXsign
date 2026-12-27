// Checks that a vector layer's box follows its paths without moving them on the page,
// also when the layer is rotated.
import { applyToPoint } from '../geometry/matrix';
import { localMatrix } from '../geometry/nodeTransform';
import { sampleDesign } from '../../testing/sampleDesign';
import type { VectorNode, VectorPath } from './nodeTypes';
import { fitVectorToPaths } from './vectorFit';

function vectorNode(rotation: number): VectorNode {
  const { inner } = sampleDesign();
  return {
    ...inner,
    type: 'vector',
    x: 100,
    y: 50,
    width: 10,
    height: 10,
    rotation,
    paths: [
      {
        points: [
          { x: 0, y: 0 },
          { x: 10, y: 10 },
        ],
        closed: false,
      },
    ],
    fillRule: 'nonzero',
  };
}

const grown: VectorPath[] = [
  {
    points: [
      { x: -10, y: 0 },
      { x: 10, y: 30 },
    ],
    closed: false,
  },
];

describe('fitVectorToPaths', () => {
  it('moves and resizes the box so the paths start at 0, 0', () => {
    const fit = fitVectorToPaths(vectorNode(0), grown);
    expect(fit).toMatchObject({ x: 90, y: 50, width: 20, height: 30 });
    expect(fit.paths[0]?.points[0]).toEqual({ x: 0, y: 0 });
  });

  it('keeps points in place on the page when the layer is rotated', () => {
    const node = vectorNode(30);
    const before = applyToPoint(localMatrix(node), { x: 10, y: 30 });
    const fitted = { ...node, ...fitVectorToPaths(node, grown) };
    const after = applyToPoint(localMatrix(fitted), fitted.paths[0]?.points[1] ?? { x: 0, y: 0 });
    expect(after.x).toBeCloseTo(before.x);
    expect(after.y).toBeCloseTo(before.y);
  });
});
