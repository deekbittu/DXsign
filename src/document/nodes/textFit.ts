// Keeps text boxes in step with their text. Measuring needs the font engine, which lives in
// the renderer, so the renderer registers a measurer at start-up; until then (and in tests
// without fonts) boxes keep the size they have. Resizing a text box by hand also changes
// how it sizes: a resized auto-width box wraps (auto height), a box given a height is fixed.
import type { DxhNode, TextNode } from './nodeTypes';

export interface TextSize {
  readonly width: number;
  readonly height: number;
}

/** Measures text: `maxWidth` null means one line per paragraph, as wide as it needs. */
export type TextMeasurer = (node: TextNode, maxWidth: number | null) => TextSize;

let measurer: TextMeasurer | null = null;

export function setTextMeasurer(next: TextMeasurer | null): void {
  measurer = next;
}

/** Measures text with the registered measurer, or null before fonts are ready. */
export function measureText(node: TextNode, maxWidth: number | null): TextSize | null {
  return measurer ? measurer(node, maxWidth) : null;
}

function sizingAfter(node: TextNode, change: Partial<DxhNode>): TextNode['sizing'] {
  if ('sizing' in change) return node.sizing;
  if ('height' in change && node.sizing !== 'fixed') return 'fixed';
  if ('width' in change && node.sizing === 'auto-width') return 'auto-height';
  return node.sizing;
}

/** The text layer after `change`, with its sizing rule applied and its box measured. */
export function fitTextNode(node: TextNode, change: Partial<DxhNode> = {}): TextNode {
  const sizing = sizingAfter(node, change);
  const next = sizing === node.sizing ? node : { ...node, sizing };
  if (!measurer || sizing === 'fixed') return next;
  const size = measurer(next, sizing === 'auto-width' ? null : next.width);
  const width = sizing === 'auto-width' ? size.width : next.width;
  if (width === next.width && size.height === next.height) return next;
  return { ...next, width, height: size.height };
}
