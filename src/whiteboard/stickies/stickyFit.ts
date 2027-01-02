// Keeps a sticky note's text inside the note. After every edit that touches a note (or
// its text), the text fills the note minus a margin, the author label sits along the
// bottom, and the text gets the largest size that still fits, so short notes read big
// and long ones shrink. Runs inside settleDocument, so undo and previews include it.
import type { DxhDocument } from '../../document/documentModel';
import type { DxhNode, FrameNode, NodeId, TextNode } from '../../document/nodes/nodeTypes';
import { measureText } from '../../document/nodes/textFit';

const MARGIN = 16;
const AUTHOR_HEIGHT = 16;
const AUTHOR_FONT_SIZE = 12;
const AUTHOR_GAP = 4;
const LARGEST_FONT_SIZE = 32;
const SMALLEST_FONT_SIZE = 8;
const FONT_SIZE_STEP = 4;
/** Text sizes tried from largest to smallest (32 to 8); the last one is used when nothing fits. */
export const STICKY_FONT_SIZES: readonly number[] = Array.from(
  { length: (LARGEST_FONT_SIZE - SMALLEST_FONT_SIZE) / FONT_SIZE_STEP + 1 },
  (_, index) => LARGEST_FONT_SIZE - index * FONT_SIZE_STEP,
);

export function isSticky(node: DxhNode | undefined): node is FrameNode & { sticky: object } {
  return node?.type === 'frame' && node.sticky !== undefined;
}

/** The sticky note a layer belongs to: itself, or the note it sits in. */
export function stickyOf(document: DxhDocument, node: DxhNode | undefined): FrameNode | null {
  if (!node) return null;
  if (isSticky(node)) return node;
  const parent = document.nodes[node.parentId];
  return isSticky(parent) ? parent : null;
}

/** The note's text layer: its first child. */
export function stickyBodyOf(document: DxhDocument, sticky: FrameNode): TextNode | null {
  const body = document.nodes[sticky.childIds[0] ?? ''];
  return body?.type === 'text' ? body : null;
}

function fittedFontSize(body: TextNode): number {
  if (body.characters.trim() === '') return LARGEST_FONT_SIZE;
  for (const fontSize of STICKY_FONT_SIZES) {
    const size = measureText({ ...body, fontSize }, body.width);
    if (!size) return body.fontSize;
    if (size.height <= body.height) return fontSize;
  }
  return SMALLEST_FONT_SIZE;
}

function placedBody(sticky: FrameNode, body: TextNode, hasAuthor: boolean): TextNode {
  const authorSpace = hasAuthor ? AUTHOR_HEIGHT + AUTHOR_GAP : 0;
  const box = {
    x: MARGIN,
    y: MARGIN,
    width: Math.max(1, sticky.width - MARGIN * 2),
    height: Math.max(1, sticky.height - MARGIN * 2 - authorSpace),
  };
  const placed = { ...body, ...box, sizing: 'fixed' as const };
  return { ...placed, fontSize: fittedFontSize(placed) };
}

function placedAuthor(sticky: FrameNode, label: TextNode): TextNode {
  return {
    ...label,
    x: MARGIN,
    y: Math.max(0, sticky.height - MARGIN - AUTHOR_HEIGHT),
    width: Math.max(1, sticky.width - MARGIN * 2),
    height: AUTHOR_HEIGHT,
    fontSize: AUTHOR_FONT_SIZE,
    sizing: 'fixed',
  };
}

function sameBox(first: TextNode, second: TextNode): boolean {
  return (
    first.x === second.x &&
    first.y === second.y &&
    first.width === second.width &&
    first.height === second.height &&
    first.fontSize === second.fontSize &&
    first.sizing === second.sizing
  );
}

/** The note's text and author label, placed; only layers that moved or resized. */
function fittedChildren(document: DxhDocument, sticky: FrameNode): TextNode[] {
  const [bodyId, labelId] = sticky.childIds;
  const body = document.nodes[bodyId ?? ''];
  const label = document.nodes[labelId ?? ''];
  const hasLabel = label?.type === 'text';
  const changed: TextNode[] = [];
  if (body?.type === 'text') {
    const placed = placedBody(sticky, body, hasLabel);
    if (!sameBox(placed, body)) changed.push(placed);
  }
  if (hasLabel) {
    const placed = placedAuthor(sticky, label);
    if (!sameBox(placed, label)) changed.push(placed);
  }
  return changed;
}

/** Fits the text of every sticky note that `ids` touch. */
export function settleStickies(document: DxhDocument, ids: readonly NodeId[]): DxhDocument {
  const stickies = new Map<NodeId, FrameNode>();
  for (const id of ids) {
    const sticky = stickyOf(document, document.nodes[id]);
    if (sticky) stickies.set(sticky.id, sticky);
  }
  const updates: Record<NodeId, DxhNode> = {};
  for (const sticky of stickies.values()) {
    for (const child of fittedChildren(document, sticky)) updates[child.id] = child;
  }
  if (Object.keys(updates).length === 0) return document;
  return { ...document, nodes: { ...document.nodes, ...updates } };
}
