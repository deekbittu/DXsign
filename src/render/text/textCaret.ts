// Where the caret and the selection sit in laid-out text, and which character a point
// falls on. Positions are in the layer's own box (vertical alignment included).
import type { Rect } from '../../document/geometry/rect';
import { fontEngine } from './fontLibrary';
import type { TextLayout } from './textLayout';

export interface CaretBox {
  readonly x: number;
  readonly y: number;
  readonly height: number;
}

function lineFor(layout: TextLayout, index: number) {
  const lines = layout.paragraph.getLineMetrics();
  let found = lines[0];
  for (const line of lines) if (line.startIndex <= index) found = line;
  return found;
}

function rectsFor(layout: TextLayout, start: number, end: number): Rect[] {
  const engine = fontEngine();
  if (!engine || end <= start) return [];
  const { canvasKit } = engine;
  return layout.paragraph
    .getRectsForRange(start, end, canvasKit.RectHeightStyle.Max, canvasKit.RectWidthStyle.Tight)
    .map(({ rect }) => {
      const [left = 0, top = 0, right = 0, bottom = 0] = rect;
      return { x: left, y: top + layout.offsetY, width: right - left, height: bottom - top };
    });
}

/** The caret before the character at `index`. */
export function caretBox(layout: TextLayout, characters: string, index: number): CaretBox {
  const line = lineFor(layout, index);
  const top = line ? line.baseline - line.ascent : 0;
  const height = line ? line.ascent + line.descent : layout.paragraph.getHeight();
  const startsLine = !line || index <= line.startIndex || characters[index - 1] === '\n';
  const before = startsLine ? [] : rectsFor(layout, index - 1, index);
  const last = before.at(-1);
  const x = last ? last.x + last.width : (line?.left ?? 0);
  return { x, y: top + layout.offsetY, height };
}

export function selectionRects(layout: TextLayout, start: number, end: number): Rect[] {
  return rectsFor(layout, Math.min(start, end), Math.max(start, end));
}

/** The caret position nearest a point in the layer's box. */
export function indexAtPoint(layout: TextLayout, x: number, y: number): number {
  return layout.paragraph.getGlyphPositionAtCoordinate(x, y - layout.offsetY).pos;
}
