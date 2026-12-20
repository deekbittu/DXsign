// Finds the line of a field inside JSON text, so a validation problem can point to the
// exact place in the file, and describes the field path in plain words.
import { findNodeAtLocation, parseTree } from 'jsonc-parser';
import { offsetToPosition, type TextPosition } from './textPosition';

export type JsonPath = readonly (string | number)[];

/** Turns "/pages/0/name" (JSON Pointer) into ["pages", 0, "name"]. */
export function pointerToPath(pointer: string): JsonPath {
  if (pointer === '') return [];
  return pointer
    .slice(1)
    .split('/')
    .map((segment) => segment.replace(/~1/g, '/').replace(/~0/g, '~'))
    .map((segment) => (/^\d+$/.test(segment) ? Number(segment) : segment));
}

/** Position of the value at `path`, or of its closest existing parent. */
export function locateJsonPath(text: string, path: JsonPath): TextPosition {
  const root = parseTree(text);
  if (!root) return { line: 1, column: 1 };
  for (let length = path.length; length >= 0; length -= 1) {
    const node = findNodeAtLocation(root, [...path.slice(0, length)]);
    if (node) return offsetToPosition(text, node.offset);
  }
  return { line: 1, column: 1 };
}

/** "pages → 1st → name" style path for messages; array indexes become ordinals. */
export function describeJsonPath(path: JsonPath): string {
  return path
    .map((segment) => (typeof segment === 'number' ? `item ${String(segment + 1)}` : segment))
    .join(' → ');
}
