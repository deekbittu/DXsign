// Builds a .dxh design with two frames of 500 rectangles each, named alike, so clicking
// the first frame smart animates every rectangle to its place in the second. Used by the
// transition speed test.
const LAYER_COUNT = 500;
const COLUMNS = 25;
const PITCH = 16;
const SIZE = 12;
const FRAME_WIDTH = COLUMNS * PITCH;
const FRAME_HEIGHT = (LAYER_COUNT / COLUMNS) * PITCH;
const FRAME_GAP = 100;
const DURATION_MS = 1000;
const COLORS = ['#0e9f9a', '#e2725b', '#4f6bed', '#f2b84b'] as const;
const PAGE_ID = 'page_smart';
export const SMART_LAYER_COUNT = LAYER_COUNT;
export const SMART_DURATION_MS = DURATION_MS;

const base = {
  rotation: 0,
  visible: true,
  locked: false,
  opacity: 1,
  cornerRadius: 0,
  blendMode: 'normal',
  strokes: [],
  effects: [],
};
const solid = (color: string) => [{ type: 'solid', color, opacity: 1, visible: true }];

function rectangles(frameId: string, second: boolean, nodes: Record<string, unknown>) {
  const ids: string[] = [];
  for (let index = 0; index < LAYER_COUNT; index += 1) {
    const id = `${frameId}_r${String(index)}`;
    const place = second ? LAYER_COUNT - 1 - index : index;
    ids.push(id);
    nodes[id] = {
      id,
      type: 'rectangle',
      name: `Rectangle ${String(index)}`,
      parentId: frameId,
      x: (place % COLUMNS) * PITCH,
      y: Math.floor(place / COLUMNS) * PITCH,
      width: SIZE,
      height: SIZE,
      ...base,
      rotation: second ? 45 : 0,
      fills: solid(COLORS[(index + (second ? 1 : 0)) % COLORS.length] ?? '#000000'),
    };
  }
  return ids;
}

function frame(index: number, nodes: Record<string, unknown>) {
  const id = `node_screen${String(index)}`;
  const reactions =
    index === 0
      ? [
          {
            id: 'link_smart',
            trigger: { type: 'click' },
            action: { type: 'navigate', destinationId: 'node_screen1' },
            transition: {
              type: 'smart-animate',
              durationMs: DURATION_MS,
              easing: { type: 'linear' },
            },
          },
        ]
      : undefined;
  nodes[id] = {
    id,
    type: 'frame',
    name: `Screen ${String(index + 1)}`,
    parentId: PAGE_ID,
    x: index * (FRAME_WIDTH + FRAME_GAP),
    y: 0,
    width: FRAME_WIDTH,
    height: FRAME_HEIGHT,
    ...base,
    fills: solid('#ffffff'),
    clipContent: true,
    childIds: rectangles(id, index === 1, nodes),
    layoutGrids: [],
    ...(reactions ? { reactions } : {}),
  };
  return id;
}

export function buildSmartAnimateDocument(): string {
  const nodes: Record<string, unknown> = {};
  const childIds = [frame(0, nodes), frame(1, nodes)];
  return JSON.stringify({
    formatVersion: 3,
    type: 'design',
    id: 'doc_smart',
    name: 'Smart animate',
    pages: [{ id: PAGE_ID, name: 'Page 1', childIds }],
    nodes,
    assets: {},
  });
}
