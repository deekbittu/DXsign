// Turns absolute SVG path data (M, L, Q, C, Z: what CanvasKit's toSVGString and
// opentype.js write) into PDF path operators. PDF has no quadratic curves, so each one
// becomes the cubic curve that draws the same shape.
import { appendBezierCurve, closePath, lineTo, moveTo, type PDFOperator } from 'pdf-lib';

const TOKEN = /[MLQCZ]|-?(?:\d+\.?\d*|\.\d+)(?:e[-+]?\d+)?/gi;
/** A quadratic curve's control point sits two thirds of the way along each cubic handle. */
const CUBIC_DEGREE = 3;
const TWO_THIRDS = (CUBIC_DEGREE - 1) / CUBIC_DEGREE;
const ARGUMENTS: Readonly<Record<string, number>> = { M: 2, L: 2, Q: 4, C: 6, Z: 0 };

interface PathState {
  x: number;
  y: number;
  readonly operators: PDFOperator[];
}

function quadToCubic(state: PathState, values: readonly number[]): void {
  const [qx = 0, qy = 0, x = 0, y = 0] = values;
  const c1x = state.x + TWO_THIRDS * (qx - state.x);
  const c1y = state.y + TWO_THIRDS * (qy - state.y);
  const c2x = x + TWO_THIRDS * (qx - x);
  const c2y = y + TWO_THIRDS * (qy - y);
  state.operators.push(appendBezierCurve(c1x, c1y, c2x, c2y, x, y));
}

function apply(state: PathState, command: string, values: readonly number[]): void {
  const [a = 0, b = 0, c = 0, d = 0, e = 0, f = 0] = values;
  if (command === 'M') state.operators.push(moveTo(a, b));
  if (command === 'L') state.operators.push(lineTo(a, b));
  if (command === 'C') state.operators.push(appendBezierCurve(a, b, c, d, e, f));
  if (command === 'Q') quadToCubic(state, values);
  if (command === 'Z') state.operators.push(closePath());
  const count = values.length;
  if (count >= 2) {
    state.x = values[count - 2] ?? state.x;
    state.y = values[count - 1] ?? state.y;
  }
}

export function svgPathToPdf(pathData: string): PDFOperator[] {
  const tokens = pathData.match(TOKEN) ?? [];
  const state: PathState = { x: 0, y: 0, operators: [] };
  let index = 0;
  while (index < tokens.length) {
    const command = (tokens[index] ?? '').toUpperCase();
    const count = ARGUMENTS[command];
    index += 1;
    if (count === undefined) continue;
    do {
      const values = tokens.slice(index, index + count).map(Number);
      index += count;
      apply(state, command, values);
    } while (
      count > 0 &&
      index < tokens.length &&
      ARGUMENTS[(tokens[index] ?? '').toUpperCase()] === undefined
    );
  }
  return state.operators;
}
