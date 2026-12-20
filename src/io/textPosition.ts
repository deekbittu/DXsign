// Converts a character offset in a file into a line and column that people can find in
// a text editor (both start at 1).

export interface TextPosition {
  readonly line: number;
  readonly column: number;
}

const NEWLINE = '\n';

export function offsetToPosition(text: string, offset: number): TextPosition {
  const before = text.slice(0, Math.max(0, offset));
  const lastNewline = before.lastIndexOf(NEWLINE);
  const line = before.split(NEWLINE).length;
  return { line, column: offset - lastNewline };
}

/** Offset of the last visible character before `offset`, for "missing comma" style errors. */
export function previousVisibleOffset(text: string, offset: number): number {
  let index = Math.min(offset, text.length) - 1;
  while (index > 0 && /\s/.test(text.charAt(index))) index -= 1;
  return Math.max(index, 0);
}
