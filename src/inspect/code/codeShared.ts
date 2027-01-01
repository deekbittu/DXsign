// Pieces every code generator shares: token names turned into code names, colors as
// numbers, gradient angles, and the visible fills, strokes and effects of a layer. The
// generators only read the layer; they never change it.
import type { DxhDocument } from '../../document/documentModel';
import type {
  DxhNode,
  Effect,
  GradientPaint,
  Paint,
  ShadowEffect,
  Stroke,
} from '../../document/nodes/nodeTypes';
import { styleName, variableName } from '../values/tokenNames';

export type CodeLanguage = 'css' | 'tailwind' | 'swiftui' | 'compose';
export const CODE_LANGUAGES: readonly CodeLanguage[] = ['css', 'tailwind', 'swiftui', 'compose'];

/** "Brand / Primary" becomes "brand-primary", for CSS custom properties. */
export function kebabName(name: string): string {
  return name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

/** "Brand / Primary" becomes "brandPrimary", for Swift and Kotlin names. */
export function camelName(name: string): string {
  const [first = '', ...rest] = kebabName(name).split('-');
  return first + rest.map((word) => word.charAt(0).toUpperCase() + word.slice(1)).join('');
}

const HEX_RADIX = 16;
const CHANNEL_MAX = 255;
const CHANNEL_DIGITS = 2;
const DECIMALS = 3;
const RED_START = 1;
const GREEN_START = RED_START + CHANNEL_DIGITS;
const BLUE_START = GREEN_START + CHANNEL_DIGITS;

/** Red, green and blue from 0 to 1, rounded to three decimals. */
export function unitChannels(hex: string): readonly [number, number, number] {
  const channel = (start: number) => {
    const value = parseInt(hex.slice(start, start + CHANNEL_DIGITS), HEX_RADIX) / CHANNEL_MAX;
    return Number(value.toFixed(DECIMALS));
  };
  return [channel(RED_START), channel(GREEN_START), channel(BLUE_START)];
}

/** "#0e9f9a" at 50% becomes "7F0E9F9A": alpha first, as Android colors are written. */
export function argbHex(hex: string, opacity: number): string {
  const alpha = Math.round(opacity * CHANNEL_MAX)
    .toString(HEX_RADIX)
    .padStart(CHANNEL_DIGITS, '0');
  return `${alpha}${hex.slice(1)}`.toUpperCase();
}

const DEGREES_PER_HALF_TURN = 180;
const FULL_TURN = 360;

/**
 * The CSS angle of a linear gradient on a box of this size: 0 points up, 90 right. The
 * gradient's points are in the box's own 0 to 1 space, so the box's shape matters.
 */
export function gradientAngle(paint: GradientPaint, width: number, height: number): number {
  const dx = (paint.to.x - paint.from.x) * width;
  const dy = (paint.to.y - paint.from.y) * height;
  const degrees = (Math.atan2(dx, -dy) * DEGREES_PER_HALF_TURN) / Math.PI;
  return Math.round((degrees + FULL_TURN) % FULL_TURN);
}

export function visibleFills(node: DxhNode): readonly Paint[] {
  return node.fills.filter((paint) => paint.visible);
}

export function visibleStrokes(node: DxhNode): readonly Stroke[] {
  return node.strokes.filter((stroke) => stroke.visible);
}

export function visibleShadows(node: DxhNode): readonly ShadowEffect[] {
  return node.effects.filter(
    (effect): effect is ShadowEffect => effect.visible && 'color' in effect,
  );
}

export function visibleBlur(node: DxhNode, type: Effect['type']): number | null {
  const blur = node.effects.find((effect) => effect.visible && effect.type === type);
  return blur && 'radius' in blur ? blur.radius : null;
}

/** The token names a layer's values come from, for the generators to name in code. */
export interface LayerTokens {
  readonly fill: string | null;
  readonly stroke: string | null;
  readonly cornerRadius: string | null;
  readonly opacity: string | null;
  readonly gap: string | null;
  readonly padding: string | null;
  readonly text: string | null;
  readonly effect: string | null;
}

export function layerTokens(document: DxhDocument, node: DxhNode): LayerTokens {
  return {
    fill: variableName(document, node, 'fill') ?? styleName(document, node, 'fill'),
    stroke: variableName(document, node, 'stroke'),
    cornerRadius: variableName(document, node, 'cornerRadius'),
    opacity: variableName(document, node, 'opacity'),
    gap: variableName(document, node, 'gap'),
    padding: variableName(document, node, 'padding'),
    text: styleName(document, node, 'text'),
    effect: styleName(document, node, 'effect'),
  };
}

/** Numbers in code: up to two decimals, no trailing zeros. */
export function codeNumber(value: number): string {
  const PLACES = 2;
  return String(Number(value.toFixed(PLACES)));
}
