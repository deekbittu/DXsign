// The Inspect panel's content as plain data: sections of labelled values, each with the
// text to copy and, when the layer uses a style or variable, that token's name. Building
// this apart from React keeps it easy to test and lets the code generators reuse it.
import type { ColorFormat } from './colorFormats';

export interface InspectRow {
  readonly label: string;
  /** The value as shown, in the chosen color format and units. */
  readonly value: string;
  /** The name of the style or variable the value comes from, if any. */
  readonly token?: string;
  /** A color to show as a small swatch beside the value. */
  readonly swatch?: { readonly color: string; readonly opacity: number };
}

export type InspectSectionId =
  'layout' | 'autoLayout' | 'typography' | 'fills' | 'strokes' | 'effects';

export interface InspectSection {
  readonly id: InspectSectionId;
  readonly title: string;
  /** The style the whole section comes from (a fill, text or effect style). */
  readonly token?: string;
  readonly rows: readonly InspectRow[];
}

export interface ValueOptions {
  readonly colorFormat: ColorFormat;
}

/** A number as Inspect shows it: up to two decimals, no trailing zeros. */
export function formatNumber(value: number): string {
  const DECIMALS = 2;
  return String(Number(value.toFixed(DECIMALS)));
}

/** Adds a key only when its value is there, for exactOptionalPropertyTypes. */
export function withToken<T extends object>(item: T, token: string | null): T {
  return token ? { ...item, token } : item;
}
