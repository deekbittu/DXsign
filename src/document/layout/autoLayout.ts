// Auto Layout: places a frame's visible children in a row or a column with a gap and
// padding, aligns them, wraps rows when asked, stretches "fill" children to share the free
// space, and sizes a "hug" frame to its content. Pure: takes layers, returns new boxes.
import type { AutoLayout, DxhNode, FrameNode, NodeId } from '../nodes/nodeTypes';

const HALF = 0.5;

export interface Box {
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
}

export interface LayoutResult {
  /** The frame's own new size (changes only on hug axes). */
  readonly width: number;
  readonly height: number;
  /** New boxes of the children, relative to the frame. */
  readonly boxes: ReadonlyMap<NodeId, Box>;
}

interface Item {
  readonly id: NodeId;
  main: number;
  cross: number;
  readonly fillMain: boolean;
  readonly fillCross: boolean;
}

function isHorizontal(layout: AutoLayout): boolean {
  return layout.direction === 'horizontal';
}

function toItem(node: DxhNode, horizontal: boolean): Item {
  const sizing = node.layoutSizing;
  const along = horizontal ? sizing?.horizontal : sizing?.vertical;
  const across = horizontal ? sizing?.vertical : sizing?.horizontal;
  return {
    id: node.id,
    main: horizontal ? node.width : node.height,
    cross: horizontal ? node.height : node.width,
    fillMain: along === 'fill',
    fillCross: across === 'fill',
  };
}

function lineLength(items: readonly Item[], gap: number): number {
  return items.reduce((sum, item) => sum + item.main, 0) + gap * Math.max(0, items.length - 1);
}

/** Splits items into rows that fit `limit` (one row when not wrapping). */
function splitLines(items: readonly Item[], gap: number, limit: number | null): Item[][] {
  if (limit === null) return [[...items]];
  const lines: Item[][] = [];
  let line: Item[] = [];
  for (const item of items) {
    if (line.length > 0 && lineLength([...line, item], gap) > limit) {
      lines.push(line);
      line = [];
    }
    line.push(item);
  }
  if (line.length > 0) lines.push(line);
  return lines;
}

/** Gives fill items an equal share of the space the other items leave. */
function growFillItems(line: readonly Item[], gap: number, innerMain: number): void {
  const fills = line.filter((item) => item.fillMain);
  if (fills.length === 0) return;
  const fixed =
    lineLength(
      line.filter((item) => !item.fillMain),
      gap,
    ) +
    gap * fills.length;
  const share = Math.max(
    0,
    (innerMain - fixed + (line.length === fills.length ? gap : 0)) / fills.length,
  );
  for (const item of fills) item.main = share;
}

function mainStart(
  layout: AutoLayout,
  free: number,
  count: number,
): { start: number; gap: number } {
  switch (layout.primaryAlign) {
    case 'center':
      return { start: free * HALF, gap: layout.gap };
    case 'end':
      return { start: free, gap: layout.gap };
    case 'space-between':
      return count > 1
        ? { start: 0, gap: layout.gap + free / (count - 1) }
        : { start: 0, gap: layout.gap };
    default:
      return { start: 0, gap: layout.gap };
  }
}

function crossOffset(layout: AutoLayout, lineCross: number, itemCross: number): number {
  if (layout.counterAlign === 'center') return (lineCross - itemCross) * HALF;
  if (layout.counterAlign === 'end') return lineCross - itemCross;
  return 0;
}

interface Inner {
  readonly main: number | null;
  readonly cross: number | null;
}

function innerSize(frame: FrameNode, layout: AutoLayout): Inner {
  const horizontal = isHorizontal(layout);
  const { top, right, bottom, left } = layout.padding;
  const width = frame.layoutSizing?.horizontal === 'hug' ? null : frame.width - left - right;
  const height = frame.layoutSizing?.vertical === 'hug' ? null : frame.height - top - bottom;
  return horizontal ? { main: width, cross: height } : { main: height, cross: width };
}

function placeLines(lines: Item[][], layout: AutoLayout, inner: Inner) {
  const horizontal = isHorizontal(layout);
  const { top, left } = layout.padding;
  const boxes = new Map<NodeId, Box>();
  let crossCursor = 0;
  let widest = 0;
  for (const line of lines) {
    if (inner.main !== null) growFillItems(line, layout.gap, inner.main);
    const lineCross =
      lines.length === 1 && inner.cross !== null
        ? inner.cross
        : Math.max(0, ...line.map((item) => item.cross));
    const used = lineLength(line, layout.gap);
    const spacing = mainStart(layout, inner.main === null ? 0 : inner.main - used, line.length);
    let cursor = spacing.start;
    for (const item of line) {
      const cross = item.fillCross ? lineCross : item.cross;
      const along = cursor;
      const across = crossCursor + crossOffset(layout, lineCross, cross);
      boxes.set(
        item.id,
        horizontal
          ? { x: left + along, y: top + across, width: item.main, height: cross }
          : { x: left + across, y: top + along, width: cross, height: item.main },
      );
      cursor += item.main + spacing.gap;
    }
    widest = Math.max(widest, used);
    crossCursor += lineCross + layout.gap;
  }
  return { boxes, contentMain: widest, contentCross: Math.max(0, crossCursor - layout.gap) };
}

/** Lays out `frame`'s visible children (looked up in `nodes`). */
export function layoutAutoFrame(
  frame: FrameNode,
  layout: AutoLayout,
  nodes: Readonly<Record<NodeId, DxhNode>>,
): LayoutResult {
  const horizontal = isHorizontal(layout);
  const children = frame.childIds.flatMap((id) => {
    const node = nodes[id];
    return node?.visible ? [node] : [];
  });
  const items = children.map((node) => toItem(node, horizontal));
  const inner = innerSize(frame, layout);
  const wrapLimit = layout.wrap && horizontal ? inner.main : null;
  const placed = placeLines(splitLines(items, layout.gap, wrapLimit), layout, inner);
  const { top, right, bottom, left } = layout.padding;
  const mainSize = inner.main ?? placed.contentMain;
  const crossSize = inner.cross ?? placed.contentCross;
  return {
    width: (horizontal ? mainSize : crossSize) + left + right,
    height: (horizontal ? crossSize : mainSize) + top + bottom,
    boxes: placed.boxes,
  };
}
