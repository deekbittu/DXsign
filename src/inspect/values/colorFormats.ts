// Writes a "#rrggbb" color with an opacity the way a developer asks for it: hex (with the
// opacity as a percentage when it isn't 100%), rgb()/rgba() or hsl()/hsla().

export type ColorFormat = 'hex' | 'rgb' | 'hsl';

export const COLOR_FORMATS: readonly ColorFormat[] = ['hex', 'rgb', 'hsl'];

const HEX_RADIX = 16;
const CHANNEL_MAX = 255;
const PERCENT = 100;
const DEGREES = 360;
const HUE_SECTOR = 60;
const HALF = 0.5;
const OPACITY_DECIMALS = 2;
/** Where each channel's two hex digits start in "#rrggbb". */
const CHANNEL_DIGITS = 2;
const RED_START = 1;
const GREEN_START = RED_START + CHANNEL_DIGITS;
const BLUE_START = GREEN_START + CHANNEL_DIGITS;
const GREEN_SECTOR = 2;
const BLUE_SECTOR = 4;
const SECTORS = 6;

interface Rgb {
  readonly r: number;
  readonly g: number;
  readonly b: number;
}

/** Red, green and blue from 0 to 255. */
export function parseHex(hex: string): Rgb {
  const channel = (start: number) => parseInt(hex.slice(start, start + CHANNEL_DIGITS), HEX_RADIX);
  return { r: channel(RED_START), g: channel(GREEN_START), b: channel(BLUE_START) };
}

function hueOf({ r, g, b }: Rgb, max: number, delta: number): number {
  if (delta === 0) return 0;
  const raw =
    max === r
      ? ((g - b) / delta) % SECTORS
      : max === g
        ? (b - r) / delta + GREEN_SECTOR
        : (r - g) / delta + BLUE_SECTOR;
  return Math.round((raw * HUE_SECTOR + DEGREES) % DEGREES);
}

/** Hue in degrees, saturation and lightness in percent. */
export function toHsl(hex: string): { h: number; s: number; l: number } {
  const rgb = parseHex(hex);
  const unit = { r: rgb.r / CHANNEL_MAX, g: rgb.g / CHANNEL_MAX, b: rgb.b / CHANNEL_MAX };
  const max = Math.max(unit.r, unit.g, unit.b);
  const min = Math.min(unit.r, unit.g, unit.b);
  const delta = max - min;
  const lightness = (max + min) * HALF;
  const saturation = delta === 0 ? 0 : delta / (1 - Math.abs(2 * lightness - 1));
  return {
    h: hueOf(unit, max, delta),
    s: Math.round(saturation * PERCENT),
    l: Math.round(lightness * PERCENT),
  };
}

function opacityNumber(opacity: number): string {
  return String(Number(opacity.toFixed(OPACITY_DECIMALS)));
}

export function formatPercent(opacity: number): string {
  return `${String(Math.round(opacity * PERCENT))}%`;
}

export function formatColor(hex: string, opacity: number, format: ColorFormat): string {
  const isOpaque = opacity >= 1;
  if (format === 'hex') {
    const upper = hex.toUpperCase();
    return isOpaque ? upper : `${upper} ${formatPercent(opacity)}`;
  }
  if (format === 'rgb') {
    const { r, g, b } = parseHex(hex);
    const channels = `${String(r)}, ${String(g)}, ${String(b)}`;
    return isOpaque ? `rgb(${channels})` : `rgba(${channels}, ${opacityNumber(opacity)})`;
  }
  const { h, s, l } = toHsl(hex);
  const parts = `${String(h)}, ${String(s)}%, ${String(l)}%`;
  return isOpaque ? `hsl(${parts})` : `hsla(${parts}, ${opacityNumber(opacity)})`;
}
