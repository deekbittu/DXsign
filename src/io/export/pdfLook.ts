// PDF operators for one layer's vector look in page coordinates: solid fills, and strokes
// centered, inside (clipped to the outline) or outside (clipped to everything but the
// outline). Transparency comes from small graphics states that the page shares.
import {
  clip,
  clipEvenOdd,
  endPath,
  fill,
  PDFOperator,
  PDFOperatorNames,
  popGraphicsState,
  pushGraphicsState,
  rectangle,
  setFillingRgbColor,
  setGraphicsState,
  setLineWidth,
  setStrokingRgbColor,
  stroke,
  type PDFName,
} from 'pdf-lib';
import type { Rect } from '../../document/geometry/rect';
import type { DxhNode, Stroke } from '../../document/nodes/nodeTypes';
import { svgPathToPdf } from './pdfPath';

const fillEvenOdd = (): PDFOperator => PDFOperator.of(PDFOperatorNames.FillEvenOdd);

const HEX_RADIX = 16;
const CHANNEL_MAX = 255;
const STROKE_DOUBLE = 2;
/** Characters per color channel in "#rrggbb". */
const CHANNEL_LENGTH = 2;
const CHANNEL_COUNT = 3;

export type AlphaState = (fillAlpha: number, strokeAlpha: number) => PDFName;

export interface PagePath {
  /** Absolute SVG path data in page coordinates. */
  readonly pathData: string;
  readonly evenOdd: boolean;
}

function rgb(hex: string): [number, number, number] {
  const channels = Array.from({ length: CHANNEL_COUNT }, (_, index) => {
    const start = 1 + index * CHANNEL_LENGTH;
    const value = Number.parseInt(hex.slice(start, start + CHANNEL_LENGTH), HEX_RADIX);
    return Number.isNaN(value) ? 0 : value / CHANNEL_MAX;
  });
  return [channels[0] ?? 0, channels[1] ?? 0, channels[2] ?? 0];
}

function fillOperators(
  node: DxhNode,
  path: PagePath,
  opacity: number,
  alpha: AlphaState,
): PDFOperator[] {
  if (node.type === 'line') return [];
  return node.fills.flatMap((paint) => {
    if (!paint.visible || paint.type !== 'solid') return [];
    return [
      setGraphicsState(alpha(paint.opacity * opacity, 1)),
      setFillingRgbColor(...rgb(paint.color)),
      ...svgPathToPdf(path.pathData),
      path.evenOdd ? fillEvenOdd() : fill(),
    ];
  });
}

function strokeClip(node: DxhNode, path: PagePath, line: Stroke, page: Rect): PDFOperator[] {
  if (node.type === 'line' || line.align === 'center') return [];
  if (line.align === 'inside') return [...svgPathToPdf(path.pathData), clip(), endPath()];
  const outer = rectangle(page.x, page.y, page.width, page.height);
  return [outer, ...svgPathToPdf(path.pathData), clipEvenOdd(), endPath()];
}

function strokeOperators(
  node: DxhNode,
  path: PagePath,
  opacity: number,
  alpha: AlphaState,
  page: Rect,
): PDFOperator[] {
  return node.strokes.flatMap((line) => {
    if (!line.visible || line.weight <= 0) return [];
    const centered = node.type === 'line' || line.align === 'center';
    return [
      pushGraphicsState(),
      ...strokeClip(node, path, line, page),
      setGraphicsState(alpha(1, line.opacity * opacity)),
      setStrokingRgbColor(...rgb(line.color)),
      setLineWidth(centered ? line.weight : line.weight * STROKE_DOUBLE),
      ...svgPathToPdf(path.pathData),
      stroke(),
      popGraphicsState(),
    ];
  });
}

export function vectorLook(
  node: DxhNode,
  path: PagePath,
  opacity: number,
  alpha: AlphaState,
  page: Rect,
): PDFOperator[] {
  return [
    ...fillOperators(node, path, opacity, alpha),
    ...strokeOperators(node, path, opacity, alpha, page),
  ];
}

/** True when PDF can draw the layer's look as vectors: solid fills, no effects, normal blend. */
export function hasVectorLook(node: DxhNode): boolean {
  return (
    node.blendMode === 'normal' &&
    node.effects.every((effect) => !effect.visible) &&
    node.fills.every((paint) => !paint.visible || paint.type === 'solid')
  );
}

export function clipTo(path: PagePath): PDFOperator[] {
  return [...svgPathToPdf(path.pathData), path.evenOdd ? clipEvenOdd() : clip(), endPath()];
}
