// Board elements that hold text: sticky notes and board shapes. Both are frames whose
// text is edited by double-clicking the element, and both are picked whole by a click,
// as are stamps.
import type { DxhDocument } from '../../document/documentModel';
import type { DxhNode, FrameNode, TextNode } from '../../document/nodes/nodeTypes';

export function isTextHolder(node: DxhNode | undefined): node is FrameNode {
  return node?.type === 'frame' && (node.sticky !== undefined || node.boardShape !== undefined);
}

/** The text holder a layer belongs to: itself, or the holder it sits in. */
export function textHolderOf(document: DxhDocument, node: DxhNode | undefined): FrameNode | null {
  if (!node) return null;
  if (isTextHolder(node)) return node;
  const parent = document.nodes[node.parentId];
  return isTextHolder(parent) ? parent : null;
}

/** Board elements picked whole by a click: text holders and stamps. */
export function isWholeElement(node: DxhNode | undefined): node is FrameNode {
  if (node?.type !== 'frame') return false;
  return node.sticky !== undefined || node.boardShape !== undefined || node.stamp !== undefined;
}

/** The element picked whole that a layer belongs to: itself, or the one it sits in. */
export function wholeElementOf(document: DxhDocument, node: DxhNode | undefined): FrameNode | null {
  if (!node) return null;
  if (isWholeElement(node)) return node;
  const parent = document.nodes[node.parentId];
  return isWholeElement(parent) ? parent : null;
}

/** The holder's text layer: a sticky note's first child, a board shape's second. */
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
