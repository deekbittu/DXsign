// SVG shape elements as path data in their own user space: path, rect (with rounded
// corners), circle, ellipse, line, polyline and polygon. Lengths come from the browser,
// so percentages and units are already resolved.

type Shape = SVGElement & Record<string, unknown>;

const length = (element: Shape, name: string): number => {
  const value = element[name];
  return value instanceof SVGAnimatedLength ? value.baseVal.value : 0;
};

function rectPath(element: Shape): string {
  const [x, y, w, h] = ['x', 'y', 'width', 'height'].map((name) => length(element, name));
  if (!w || !h || w <= 0 || h <= 0 || x === undefined || y === undefined) return '';
  const half = (size: number) => size / 2;
  let rx = length(element, 'rx');
  let ry = length(element, 'ry');
  if (!element.hasAttribute('rx')) rx = ry;
  if (!element.hasAttribute('ry')) ry = rx;
  rx = Math.min(rx, half(w));
  ry = Math.min(ry, half(h));
  if (rx <= 0 || ry <= 0)
    return `M${String(x)} ${String(y)}h${String(w)}v${String(h)}h${String(-w)}Z`;
  const arc = (dx: number, dy: number) =>
    `a${String(rx)} ${String(ry)} 0 0 1 ${String(dx)} ${String(dy)}`;
  return [
    `M${String(x + rx)} ${String(y)}h${String(w - 2 * rx)}`,
    arc(rx, ry),
    `v${String(h - 2 * ry)}`,
    arc(-rx, ry),
    `h${String(2 * rx - w)}`,
    arc(-rx, -ry),
    `v${String(2 * ry - h)}`,
    arc(rx, -ry),
    'Z',
  ].join('');
}

function ellipsePath(cx: number, cy: number, rx: number, ry: number): string {
  if (rx <= 0 || ry <= 0) return '';
  const arc = `A${String(rx)} ${String(ry)} 0 1 0`;
  return `M${String(cx - rx)} ${String(cy)}${arc} ${String(cx + rx)} ${String(cy)}${arc} ${String(cx - rx)} ${String(cy)}Z`;
}

function pointsPath(element: Element, closed: boolean): string {
  const numbers = (element.getAttribute('points') ?? '')
    .trim()
    .split(/[\s,]+/)
    .map(Number);
  if (numbers.length < 2 || numbers.some(Number.isNaN)) return '';
  const pairs: string[] = [];
  for (let index = 0; index + 1 < numbers.length; index += 2) {
    pairs.push(`${String(numbers[index])} ${String(numbers[index + 1])}`);
  }
  return `M${pairs.join('L')}${closed ? 'Z' : ''}`;
}

/** The element's outline as SVG path data, or '' when it is not a shape or is empty. */
export function shapePathData(element: SVGElement): string {
  const shape = element as Shape;
  switch (element.localName) {
    case 'path':
      return element.getAttribute('d') ?? '';
    case 'rect':
      return rectPath(shape);
    case 'circle': {
      const r = length(shape, 'r');
      return ellipsePath(length(shape, 'cx'), length(shape, 'cy'), r, r);
    }
    case 'ellipse':
      return ellipsePath(
        length(shape, 'cx'),
        length(shape, 'cy'),
        length(shape, 'rx'),
        length(shape, 'ry'),
      );
    case 'line':
      return `M${String(length(shape, 'x1'))} ${String(length(shape, 'y1'))}L${String(length(shape, 'x2'))} ${String(length(shape, 'y2'))}`;
    case 'polyline':
      return pointsPath(element, false);
    case 'polygon':
      return pointsPath(element, true);
    default:
      return '';
  }
}

export const SHAPE_ELEMENTS = new Set([
  'path',
  'rect',
  'circle',
  'ellipse',
  'line',
  'polyline',
  'polygon',
]);
