// Builds the CanvasKit outline of a layer in its own box. Polygon and star corners are
// rounded with arcs between the middles of neighbouring edges. Paths are cached per layer
// version in an LRU cache, because building them on every frame would be wasted work.
import type { CanvasKit, Path, PathBuilder } from 'canvaskit-wasm';
import type { Point } from '../../document/geometry/matrix';
import { polygonPoints, starPoints } from '../../document/geometry/shapePoints';
import type { DxhNode } from '../../document/nodes/nodeTypes';
import { LruCache } from '../lruCache';

const HALF = 0.5;
/** Outlines kept ready; enough for the visible layers of a busy page. */
const PATH_CACHE_SIZE = 16_384;

const midpoint = (first: Point, second: Point): Point => ({
  x: (first.x + second.x) * HALF,
  y: (first.y + second.y) * HALF,
});

/** Closed outline through `points`, each corner rounded by up to `radius`. */
export function roundedOutline(path: PathBuilder, points: readonly Point[], radius: number): void {
  const count = points.length;
  const last = points[count - 1];
  const first = points[0];
  if (!last || !first) return;
  const start = midpoint(last, first);
  path.moveTo(start.x, start.y);
  for (let index = 0; index < count; index += 1) {
    const corner = points[index] ?? first;
    const next = points[(index + 1) % count] ?? first;
    const end = midpoint(corner, next);
    if (radius > 0) path.arcToTangent(corner.x, corner.y, end.x, end.y, radius);
    else path.lineTo(corner.x, corner.y);
  }
  path.close();
}

function boxRadius(node: DxhNode, radius: number): number {
  return Math.max(0, Math.min(radius, node.width * HALF, node.height * HALF));
}

function addOutline(canvasKit: CanvasKit, path: PathBuilder, node: DxhNode): void {
  const rect = canvasKit.XYWHRect(0, 0, node.width, node.height);
  switch (node.type) {
    case 'ellipse':
      path.addOval(rect);
      return;
    case 'line':
      path.moveTo(0, node.height * HALF);
      path.lineTo(node.width, node.height * HALF);
      return;
    case 'polygon':
      roundedOutline(
        path,
        polygonPoints(node.width, node.height, node.pointCount),
        node.cornerRadius,
      );
      return;
    case 'star': {
      const points = starPoints(node.width, node.height, node.pointCount, node.innerRadius);
      roundedOutline(path, points, node.cornerRadius);
      return;
    }
    default: {
      const radius = boxRadius(node, 'cornerRadius' in node ? node.cornerRadius : 0);
      if (radius > 0) path.addRRect(canvasKit.RRectXY(rect, radius, radius));
      else path.addRect(rect);
    }
  }
}

export class ShapePaths {
  private readonly cache = new LruCache<DxhNode, Path>(PATH_CACHE_SIZE, (path) => {
    path.delete();
  });

  constructor(private readonly canvasKit: CanvasKit) {}

  /** The layer's outline. Owned by the cache: callers must not delete it. */
  get(node: DxhNode): Path {
    const cached = this.cache.get(node);
    if (cached) return cached;
    const builder = new this.canvasKit.PathBuilder();
    addOutline(this.canvasKit, builder, node);
    const path = builder.detachAndDelete();
    this.cache.set(node, path);
    return path;
  }

  dispose(): void {
    this.cache.clear();
  }
}
