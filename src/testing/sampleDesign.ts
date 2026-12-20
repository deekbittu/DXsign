// Test helper: builds a small design with one frame holding one rectangle, plus a loose
// rectangle on the page, so tests share the same well-formed layer tree.
import { createDocument } from '../document/createDocument';
import type { DxhDocument } from '../document/documentModel';
import { createFrame, createRectangle } from '../document/nodes/createNode';
import type { FrameNode, RectangleNode } from '../document/nodes/nodeTypes';

export interface SampleDesign {
  readonly document: DxhDocument;
  readonly pageId: string;
  readonly frame: FrameNode;
  readonly inner: RectangleNode;
  readonly loose: RectangleNode;
}

/** Frame at (100, 100) sized 400 × 300 with a 50 × 50 rectangle at (10, 20) inside it. */
export function sampleDesign(): SampleDesign {
  const base = createDocument('Sample');
  const page = base.pages[0];
  if (!page) throw new Error('createDocument made no page');
  const frame0 = createFrame({ parentId: page.id, x: 100, y: 100, width: 400, height: 300 });
  const inner = createRectangle({ parentId: frame0.id, x: 10, y: 20, width: 50, height: 50 });
  const frame: FrameNode = { ...frame0, childIds: [inner.id] };
  const loose = createRectangle({ parentId: page.id, x: 600, y: 0, width: 80, height: 40 });
  const document: DxhDocument = {
    ...base,
    pages: [{ ...page, childIds: [frame.id, loose.id] }],
    nodes: { [frame.id]: frame, [inner.id]: inner, [loose.id]: loose },
  };
  return { document, pageId: page.id, frame, inner, loose };
}
