// Turns layers into vector paths in their parent's coordinates, and runs boolean
// operations on them with CanvasKit's path operations (Skia PathOps).
import type { CanvasKit, Path, PathOp } from 'canvaskit-wasm';
import { applyToPoint } from '../../document/geometry/matrix';
import { localMatrix } from '../../document/geometry/nodeTransform';
import { mapPaths, parseSvgPath } from '../../document/geometry/vectorGeometry';
import type { DxhNode, FillRule, VectorPath } from '../../document/nodes/nodeTypes';
import { addOutline, addVectorPaths } from '../../render/draw/shapePath';

export type BooleanOperation = 'union' | 'subtract' | 'intersect' | 'exclude';

function withPath<T>(path: Path | null, read: (path: Path) => T): T | null {
  if (!path) return null;
  try {
    return read(path);
  } finally {
    path.delete();
  }
}

/** The layer's outline in its own box. Lines use their stroke, since they have no area. */
function ownOutline(canvasKit: CanvasKit, node: DxhNode): VectorPath[] {
  const builder = new canvasKit.PathBuilder();
  addOutline(canvasKit, builder, node);
  const outline = builder.detachAndDelete();
  const weight = node.strokes.find((stroke) => stroke.visible)?.weight ?? 1;
  const usable = node.type === 'line' ? outline.makeStroked({ width: weight }) : outline.copy();
  outline.delete();
  return withPath(usable, (path) => parseSvgPath(path.toSVGString())) ?? [];
}

/** The layer's outline in its parent's coordinates (position and rotation applied). */
export function outlineInParent(canvasKit: CanvasKit, node: DxhNode): VectorPath[] {
  const matrix = localMatrix(node);
  return mapPaths(ownOutline(canvasKit, node), (point) => applyToPoint(matrix, point));
}

function toSkPath(canvasKit: CanvasKit, paths: readonly VectorPath[]): Path {
  const builder = new canvasKit.PathBuilder();
  addVectorPaths(builder, paths);
  return builder.detachAndDelete();
}

function skOperation(canvasKit: CanvasKit, operation: BooleanOperation) {
  const ops = canvasKit.PathOp;
  const table = {
    union: ops.Union,
    subtract: ops.Difference,
    intersect: ops.Intersect,
    exclude: ops.XOR,
  };
  return table[operation];
}

/** Applies the operation from left to right, freeing every path it was given. */
function reduceWith(canvasKit: CanvasKit, paths: Path[], op: PathOp): Path | null {
  const [first, ...rest] = paths;
  if (!first) return null;
  let result: Path | null = first;
  for (const other of rest) {
    const combined: Path | null = result ? canvasKit.Path.MakeFromOp(result, other, op) : null;
    result?.delete();
    other.delete();
    result = combined;
  }
  return result;
}

/** Paths with the fill rule they need. */
export interface VectorShape {
  readonly paths: VectorPath[];
  readonly fillRule: FillRule;
}

/**
 * Combines outlines (bottom layer first). Subtract takes every upper layer away from the
 * bottom one, as design tools usually do. Returns null when nothing is left.
 */
export function combineOutlines(
  canvasKit: CanvasKit,
  outlines: readonly (readonly VectorPath[])[],
  operation: BooleanOperation,
): VectorShape | null {
  const paths = outlines.map((outline) => toSkPath(canvasKit, outline));
  let result: Path | null;
  if (operation === 'subtract') {
    const [base, ...cutters] = paths;
    const cutter = reduceWith(canvasKit, cutters, skOperation(canvasKit, 'union'));
    result =
      base && cutter
        ? reduceWith(canvasKit, [base, cutter], skOperation(canvasKit, 'subtract'))
        : (base ?? null);
  } else {
    result = reduceWith(canvasKit, paths, skOperation(canvasKit, operation));
  }
  // Exclude leaves overlapping contours that only fill correctly under the even-odd rule.
  const combined = withPath(result, (path) => ({
    paths: parseSvgPath(path.toSVGString()),
    fillRule: path.getFillType() === canvasKit.FillType.EvenOdd ? 'evenodd' : 'nonzero',
  })) satisfies VectorShape | null;
  return combined && combined.paths.length > 0 ? combined : null;
}
