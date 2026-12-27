// Keeps a vector layer's box tight around its paths after points move. Paths are stored in
// the layer's own box (0, 0 to width, height), so when they grow or shrink the box moves
// and resizes, and the paths shift, without anything moving on the page.
import { applyToPoint, rotation } from '../geometry/matrix';
import { mapPaths, pathsBounds } from '../geometry/vectorGeometry';
import type { VectorNode, VectorPath } from './nodeTypes';

const HALF = 0.5;

export type VectorFit = Pick<VectorNode, 'paths' | 'x' | 'y' | 'width' | 'height'>;

/** New box and paths for `node` holding `paths`, given in its current box. */
export function fitVectorToPaths(node: VectorNode, paths: readonly VectorPath[]): VectorFit {
  const box = pathsBounds(paths);
  if (!box)
    return { paths: [...paths], x: node.x, y: node.y, width: node.width, height: node.height };
  const oldCenter = { x: node.width * HALF, y: node.height * HALF };
  const newCenter = { x: box.width * HALF, y: box.height * HALF };
  // The box's top-left in the parent: old center plus the rotated offset to the new center.
  const offset = applyToPoint(rotation(node.rotation), {
    x: box.x + newCenter.x - oldCenter.x,
    y: box.y + newCenter.y - oldCenter.y,
  });
  return {
    paths: mapPaths(paths, (point) => ({ x: point.x - box.x, y: point.y - box.y })),
    x: node.x + oldCenter.x + offset.x - newCenter.x,
    y: node.y + oldCenter.y + offset.y - newCenter.y,
    width: box.width,
    height: box.height,
  };
}
