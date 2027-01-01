// Scroll bar thumbs for the frames on screen that have room to scroll, in CSS pixels:
// a thin bar along the right edge for vertical scrolling and the bottom edge for
// horizontal, sized by how much of the content shows.
import type { DxhDocument } from '../../document/documentModel';
import type { Rect } from '../../document/geometry/rect';
import { subtreeIds } from '../../document/nodes/nodeTree';
import type { NodeId } from '../../document/nodes/nodeTypes';
import type { PlayerLayout } from './playerLayout';
import { maxScroll, type ScrollOffsets } from './scrolling';

export const SCROLL_BAR_PX = 4;
const SCROLL_BAR_INSET_PX = 3;
const MIN_THUMB_PX = 16;

/** The layer's box on the page, from its frame's corner down (rotation left out). */
function pageRect(document: DxhDocument, id: NodeId): Rect | null {
  const node = document.nodes[id];
  if (!node) return null;
  let { x, y } = node;
  for (
    let parent = document.nodes[node.parentId];
    parent;
    parent = document.nodes[parent.parentId]
  ) {
    x += parent.x;
    y += parent.y;
  }
  return { x, y, width: node.width, height: node.height };
}

function thumb(length: number, most: number, offset: number) {
  const size = Math.max(MIN_THUMB_PX, (length * length) / (length + most));
  return { size, start: ((length - size) * offset) / most };
}

function barsFor(rect: Rect, most: { x: number; y: number }, offset: { x: number; y: number }) {
  const bars: Rect[] = [];
  if (most.y > 0) {
    const { size, start } = thumb(rect.height, most.y, offset.y);
    const x = rect.x + rect.width - SCROLL_BAR_PX - SCROLL_BAR_INSET_PX;
    bars.push({ x, y: rect.y + start, width: SCROLL_BAR_PX, height: size });
  }
  if (most.x > 0) {
    const { size, start } = thumb(rect.width, most.x, offset.x);
    const y = rect.y + rect.height - SCROLL_BAR_PX - SCROLL_BAR_INSET_PX;
    bars.push({ x: rect.x + start, y, width: size, height: SCROLL_BAR_PX });
  }
  return bars;
}

/**
 * Thumbs for every scrolling frame in the placed frames. `shown` is the drawn document
 * (scrolled content moved); `source` is the saved one, which sets how far each can scroll.
 */
export function scrollBars(
  shown: DxhDocument,
  source: DxhDocument,
  layout: PlayerLayout,
  scroll: ScrollOffsets,
): Rect[] {
  return layout.placements.flatMap((placement) =>
    subtreeIds(shown, placement.frameId).flatMap((id) => {
      const most = maxScroll(source, id);
      const box = pageRect(shown, id);
      if ((most.x <= 0 && most.y <= 0) || !box) return [];
      const rect = {
        x: placement.origin.x + (box.x - placement.bounds.x) * layout.scale,
        y: placement.origin.y + (box.y - placement.bounds.y) * layout.scale,
        width: box.width * layout.scale,
        height: box.height * layout.scale,
      };
      const offset = scroll[id] ?? { x: 0, y: 0 };
      const scaled = { x: most.x * layout.scale, y: most.y * layout.scale };
      return barsFor(rect, scaled, { x: offset.x * layout.scale, y: offset.y * layout.scale });
    }),
  );
}
