// Reads a PDF page's drawing operations (from pdf.js, Apache-2.0) into vector layers:
// paths with their fill and stroke colors, transparency and line widths, through the
// page's transforms. Text is read separately; pictures and color blends (shadings) are
// counted for the import report.
import { createId } from '../../document/createId';
import { applyToPoint, multiply, type Matrix, type Point } from '../../document/geometry/matrix';
import { mapPaths, pathsBounds } from '../../document/geometry/vectorGeometry';
import { defaultBaseFields } from '../../document/nodes/createNode';
import type { Stroke, VectorNode, VectorPath, VectorPoint } from '../../document/nodes/nodeTypes';
import { messages } from '../../ui/messages';

/** pdf.js operation numbers (its OPS table) and path commands (its DrawOPS table). */
export const PDF_OPS = {
  setLineWidth: 2,
  setGState: 9,
  save: 10,
  restore: 11,
  transform: 12,
  stroke: 20,
  closeStroke: 21,
  fill: 22,
  eoFill: 23,
  fillStroke: 24,
  eoFillStroke: 25,
  closeFillStroke: 26,
  closeEOFillStroke: 27,
  shadingFill: 62,
  paintFormXObjectBegin: 74,
  paintFormXObjectEnd: 75,
  setStrokeRGBColor: 58,
  setFillRGBColor: 59,
  paintImageMaskXObject: 83,
  paintImageXObject: 85,
  paintInlineImageXObject: 86,
  constructPath: 91,
} as const;
const DRAW = { moveTo: 0, lineTo: 1, curveTo: 2, quadraticCurveTo: 3, closePath: 4 } as const;
const O = PDF_OPS;
const FILLS: ReadonlySet<number> = new Set([
  O.fill,
  O.eoFill,
  O.fillStroke,
  O.eoFillStroke,
  O.closeFillStroke,
  O.closeEOFillStroke,
]);
const STROKES: ReadonlySet<number> = new Set([
  O.stroke,
  O.closeStroke,
  O.fillStroke,
  O.eoFillStroke,
  O.closeFillStroke,
  O.closeEOFillStroke,
]);
const EVEN_ODD: ReadonlySet<number> = new Set([O.eoFill, O.eoFillStroke, O.closeEOFillStroke]);
const CLOSING: ReadonlySet<number> = new Set([
  O.closeStroke,
  O.closeFillStroke,
  O.closeEOFillStroke,
]);
export const PICTURE_OPS: ReadonlySet<number> = new Set([
  O.shadingFill,
  O.paintImageMaskXObject,
  O.paintImageXObject,
  O.paintInlineImageXObject,
]);
const CUBIC_DEGREE = 3;
const TWO_THIRDS = (CUBIC_DEGREE - 1) / CUBIC_DEGREE;
const BLACK = '#000000';

export interface GraphicsState {
  matrix: Matrix;
  fill: string;
  stroke: string;
  fillAlpha: number;
  strokeAlpha: number;
  lineWidth: number;
}

export const initialState = (matrix: Matrix): GraphicsState => ({
  matrix,
  fill: BLACK,
  stroke: BLACK,
  fillAlpha: 1,
  strokeAlpha: 1,
  lineWidth: 1,
});

class PathReader {
  readonly paths: VectorPath[] = [];
  private points: VectorPoint[] = [];
  private closed = false;

  constructor(private readonly matrix: Matrix) {}

  private at(x: number | undefined, y: number | undefined): Point {
    return applyToPoint(this.matrix, { x: x ?? 0, y: y ?? 0 });
  }

  finish(): void {
    if (this.points.length > 1) this.paths.push({ points: this.points, closed: this.closed });
    this.points = [];
    this.closed = false;
  }

  move(x?: number, y?: number): void {
    this.finish();
    this.points.push(this.at(x, y));
  }

  line(x?: number, y?: number): void {
    this.points.push(this.at(x, y));
  }

  curve(c1: Point, c2: Point, end: Point): void {
    const last = this.points.pop();
    if (last) this.points.push({ ...last, handleOut: c1 });
    this.points.push({ ...end, handleIn: c2 });
  }

  quad(control: Point, end: Point): void {
    const start = this.points.at(-1) ?? end;
    const lerp = (from: Point) => ({
      x: from.x + TWO_THIRDS * (control.x - from.x),
      y: from.y + TWO_THIRDS * (control.y - from.y),
    });
    this.curve(lerp(start), lerp(end), end);
  }

  close(): void {
    this.closed = true;
    this.finish();
  }

  read(data: ArrayLike<number>): VectorPath[] {
    for (let i = 0; i < data.length;) {
      const command = data[i++];
      const next = () => data[i++];
      if (command === DRAW.moveTo) this.move(next(), next());
      else if (command === DRAW.lineTo) this.line(next(), next());
      else if (command === DRAW.curveTo)
        this.curve(this.at(next(), next()), this.at(next(), next()), this.at(next(), next()));
      else if (command === DRAW.quadraticCurveTo)
        this.quad(this.at(next(), next()), this.at(next(), next()));
      else if (command === DRAW.closePath) this.close();
    }
    this.finish();
    return this.paths;
  }
}

const scaleOf = ([a, b, c, d]: Matrix) => Math.sqrt(Math.abs(a * d - b * c));

/** PDF line width 0 means the thinnest line the device can draw: 1 pixel here. */
const strokeOf = (state: GraphicsState): Stroke => ({
  color: state.stroke,
  opacity: state.strokeAlpha,
  visible: true,
  weight: state.lineWidth > 0 ? state.lineWidth * scaleOf(state.matrix) : 1,
  align: 'center',
});

/** A vector layer for one painted path, or null when the operation draws nothing. */
export function pathLayer(
  paintOp: number,
  data: ArrayLike<number>,
  state: GraphicsState,
  parentId: string,
): VectorNode | null {
  const fills = FILLS.has(paintOp);
  const strokes = STROKES.has(paintOp);
  if (!fills && !strokes) return null;
  const paths = new PathReader(state.matrix).read(data);
  const shaped = CLOSING.has(paintOp) ? paths.map((path) => ({ ...path, closed: true })) : paths;
  const box = pathsBounds(shaped);
  if (!box) return null;
  return {
    id: createId('node'),
    type: 'vector',
    name: messages.layers.defaultNames.vector,
    parentId,
    ...box,
    width: Math.max(box.width, 1),
    height: Math.max(box.height, 1),
    ...defaultBaseFields(null),
    fills: fills
      ? [{ type: 'solid', color: state.fill, opacity: state.fillAlpha, visible: true }]
      : [],
    strokes: strokes ? [strokeOf(state)] : [],
    paths: mapPaths(shaped, (point) => ({ x: point.x - box.x, y: point.y - box.y })),
    fillRule: EVEN_ODD.has(paintOp) ? 'evenodd' : 'nonzero',
  };
}

/** Applies a transform operation: later drawing goes through `matrix` first. */
export const transformed = (state: GraphicsState, matrix: Matrix): GraphicsState => ({
  ...state,
  matrix: multiply(state.matrix, matrix),
});
