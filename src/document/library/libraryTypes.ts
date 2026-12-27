// The design's own library: styles (named fills, text settings and effects), variables
// (named colors and numbers with a value per mode, such as light and dark) and the fields
// layers use to link to them. Linked values are copied into the layers, so the renderer
// and other readers never need to look them up.
import type { Effect, Paint } from '../nodes/paintTypes';

export type StyleId = string;
export type VariableId = string;
export type ModeId = string;

export interface TextStyleValue {
  readonly fontFamily: string;
  readonly fontWeight: number;
  readonly italic: boolean;
  readonly fontSize: number;
  readonly lineHeight: number | null;
  readonly letterSpacing: number;
}

interface StyleBase {
  readonly id: StyleId;
  readonly name: string;
}

export interface FillStyle extends StyleBase {
  readonly type: 'fill';
  readonly paints: readonly Paint[];
}

export interface TextStyle extends StyleBase {
  readonly type: 'text';
  readonly text: TextStyleValue;
}

export interface EffectStyle extends StyleBase {
  readonly type: 'effect';
  readonly effects: readonly Effect[];
}

export type DxhStyle = FillStyle | TextStyle | EffectStyle;
export type StyleType = DxhStyle['type'];

/** Which styles a layer uses. Changing the style changes every layer that uses it. */
export type StyleLinks = Readonly<Partial<Record<StyleType, StyleId>>>;

export interface VariableMode {
  readonly id: ModeId;
  readonly name: string;
}

export interface DxhVariable {
  readonly id: VariableId;
  readonly name: string;
  readonly type: 'color' | 'number';
  /** One value per mode: a hex color or a number. */
  readonly values: Readonly<Record<ModeId, string | number>>;
}

export interface VariableSet {
  /** The first mode is the default. */
  readonly modes: readonly VariableMode[];
  readonly variables: Readonly<Record<VariableId, DxhVariable>>;
}

/** Layer fields a variable can drive. fill and stroke mean the first fill's or stroke's color. */
export const BINDABLE_FIELDS = [
  'fill',
  'stroke',
  'opacity',
  'cornerRadius',
  'width',
  'height',
  'gap',
  'padding',
] as const;
export type BindableField = (typeof BINDABLE_FIELDS)[number];

export type VariableBindings = Readonly<Partial<Record<BindableField, VariableId>>>;

export const DEFAULT_MODE_ID = 'mode_default';
