// Reads SVG paint from the browser's computed style: colors as "#rrggbb" plus alpha, and
// gradients (linear and radial, in the shape's own box) as DXH gradient fills. Gradients
// the layer box can't express (user-space units or transforms) become their first color.
import type { GradientPaint, GradientStop, Paint } from '../../document/nodes/nodeTypes';

export interface ParsedColor {
  readonly hex: string;
  readonly alpha: number;
}

export interface PaintResult {
  readonly paint: Paint | null;
  /** True when a gradient had to be replaced with a single color. */
  readonly simplified: boolean;
}

const RGB_PATTERN = /rgba?\(\s*([\d.]+)[,\s]+([\d.]+)[,\s]+([\d.]+)(?:[,\s/]+([\d.]+%?))?\s*\)/i;
const URL_PATTERN = /url\(\s*["']?#([^"')]+)["']?\s*\)/i;
const HEX_PATTERN = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i;
const CHANNEL_MAX = 255;
const HEX_RADIX = 16;
const PERCENT = 100;
const ALPHA_GROUP = 4;
const SHORT_HEX_LENGTH = 3;
/** SVG's default radial gradient: centered, reaching the box edge. */
const CENTER = 0.5;
const NONE: PaintResult = { paint: null, simplified: false };

const toHex = (channel: number) =>
  Math.round(Math.min(CHANNEL_MAX, Math.max(0, channel)))
    .toString(HEX_RADIX)
    .padStart(2, '0');

function parseAlpha(text: string | undefined): number {
  if (text === undefined) return 1;
  return text.endsWith('%') ? Number.parseFloat(text) / PERCENT : Number.parseFloat(text);
}

/** "rgb(…)", "rgba(…)" or "#rgb"/"#rrggbb"; null for "none", "transparent" or others. */
export function parseCssColor(value: string): ParsedColor | null {
  const rgb = RGB_PATTERN.exec(value);
  if (rgb) {
    const alpha = parseAlpha(rgb[ALPHA_GROUP]);
    if (alpha === 0) return null;
    const [, red, green, blue] = rgb;
    const hex = `#${toHex(Number(red))}${toHex(Number(green))}${toHex(Number(blue))}`;
    return { hex, alpha };
  }
  const hex = HEX_PATTERN.exec(value.trim())?.[1];
  if (!hex) return null;
  const full = hex.length === SHORT_HEX_LENGTH ? hex.replace(/./g, (digit) => digit + digit) : hex;
  return { hex: `#${full.toLowerCase()}`, alpha: 1 };
}

/** A length attribute as a fraction of the box: "50%" is 0.5, "0.5" is 0.5. */
function fraction(element: Element, name: string, fallback: number): number {
  const value = element.getAttribute(name);
  if (value === null) return fallback;
  const number = Number.parseFloat(value);
  if (Number.isNaN(number)) return fallback;
  return value.trim().endsWith('%') ? number / PERCENT : number;
}

function gradientStops(gradient: Element): GradientStop[] {
  return [...gradient.querySelectorAll('stop')].flatMap((stop) => {
    const style = getComputedStyle(stop);
    const color = parseCssColor(style.getPropertyValue('stop-color'));
    if (!color) return [];
    const opacity = Number.parseFloat(style.getPropertyValue('stop-opacity') || '1');
    return [
      { position: fraction(stop, 'offset', 0), color: color.hex, opacity: color.alpha * opacity },
    ];
  });
}

function gradientPaint(gradient: Element, opacity: number): GradientPaint | null {
  const usable =
    gradient.getAttribute('gradientUnits') !== 'userSpaceOnUse' &&
    !gradient.hasAttribute('gradientTransform');
  const stops = gradientStops(gradient);
  if (!usable || stops.length < 2) return null;
  const visible = true;
  if (gradient.localName === 'radialGradient') {
    const [cx, cy, r] = [
      fraction(gradient, 'cx', CENTER),
      fraction(gradient, 'cy', CENTER),
      fraction(gradient, 'r', CENTER),
    ];
    return {
      type: 'radial',
      stops,
      from: { x: cx, y: cy },
      to: { x: cx + r, y: cy },
      opacity,
      visible,
    };
  }
  const from = { x: fraction(gradient, 'x1', 0), y: fraction(gradient, 'y1', 0) };
  const to = { x: fraction(gradient, 'x2', 1), y: fraction(gradient, 'y2', 0) };
  return { type: 'linear', stops, from, to, opacity, visible };
}

/** The paint for a computed fill or stroke value, with its opacity property applied. */
export function readPaint(root: Element, value: string, opacity: number): PaintResult {
  const reference = URL_PATTERN.exec(value)?.[1];
  if (reference) {
    const gradient = root.querySelector(`[id="${CSS.escape(reference)}"]`);
    if (!gradient || !/Gradient$/.test(gradient.localName)) return NONE;
    const paint = gradientPaint(gradient, opacity);
    if (paint) return { paint, simplified: false };
    const first = gradientStops(gradient)[0];
    if (!first) return NONE;
    return {
      paint: { type: 'solid', color: first.color, opacity: first.opacity * opacity, visible: true },
      simplified: true,
    };
  }
  const color = parseCssColor(value);
  if (!color) return NONE;
  return {
    paint: { type: 'solid', color: color.hex, opacity: color.alpha * opacity, visible: true },
    simplified: false,
  };
}
