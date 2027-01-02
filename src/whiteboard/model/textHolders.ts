// Board elements that hold text: sticky notes, board shapes and table cells. All are
// frames whose text is edited by double-clicking. Notes, shapes, stamps and whole tables
// are picked whole by a click.
import type { DxhDocument } from '../../document/documentModel';
import type { DxhNode, FrameNode, TextNode } from '../../document/nodes/nodeTypes';

export function isTextHolder(node: DxhNode | undefined): node is FrameNode {
  if (node?.type !== 'frame') return false;
  return node.sticky !== undefined || node.boardShape !== undefined || node.tableCell !== undefined;
}

/** The text holder a layer belongs to: itself, or the holder it sits in. */
export function textHolderOf(document: DxhDocument, node: DxhNode | undefined): FrameNode | null {
  if (!node) return null;
  if (isTextHolder(node)) return node;
  const parent = document.nodes[node.parentId];
  return isTextHolder(parent) ? parent : null;
}

/** Board elements picked whole by a click: notes, shapes, stamps and tables. */
export function isWholeElement(node: DxhNode | undefined): node is FrameNode {
  if (node?.type !== 'frame') return false;
  const { sticky, boardShape, stamp, boardTable } = node;
  return [sticky, boardShape, stamp, boardTable].some((info) => info !== undefined);
}

/** How many levels up a whole element can be from a layer (a table cell's text: two). */
const WHOLE_ELEMENT_DEPTH = 2;

/** The element picked whole that a layer belongs to: itself, or the outermost one it sits in. */
export function wholeElementOf(document: DxhDocument, node: DxhNode | undefined): FrameNode | null {
  let found: FrameNode | null = null;
  let current = node;
  for (let level = 0; current && level <= WHOLE_ELEMENT_DEPTH; level += 1) {
    if (isWholeElement(current)) found = current;
    current = document.nodes[current.parentId];
  }
  return found;
}

/** The holder's text layer: a note's or cell's first child, a board shape's second. */
export function holderTextOf(document: DxhDocument, holder: FrameNode): TextNode | null {
  const index = holder.boardShape ? 1 : 0;
  const text = document.nodes[holder.childIds[index] ?? ''];
  return text?.type === 'text' ? text : null;
}

/** The largest text size (from `sizes`, largest first) at which the text fits its box. */
export function fittedFontSize(
  text: TextNode,
  sizes: readonly number[],
  measure: (node: TextNode, maxWidth: number) => { height: number } | null,
): number {
  const [largest] = sizes;
  if (largest === undefined) return text.fontSize;
  if (text.characters.trim() === '') return largest;
  for (const fontSize of sizes) {
    const size = measure({ ...text, fontSize }, text.width);
    if (!size) return text.fontSize;
    if (size.height <= text.height) return fontSize;
  }
  return sizes[sizes.length - 1] ?? text.fontSize;
}
