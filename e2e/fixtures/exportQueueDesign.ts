// Builds a version 11 .dxh design with 50 frames in a grid, each holding a few colored
// rectangles and set to export as PNG at 2x, for the export queue speed test.
const FRAME_COUNT = 50;
const COLUMNS = 10;
const FRAME_WIDTH = 400;
const FRAME_HEIGHT = 300;
const GAP = 80;
const SHAPES_PER_FRAME = 6;
const SHAPE_SIZE = 50;
const SHAPE_PITCH = 60;
const PAGE_ID = 'page_queue';
const COLORS = ['#0e9f9a', '#e2725b', '#4f6bed', '#f2b84b'] as const;
export const QUEUE_FRAME_COUNT = FRAME_COUNT;

const base = {
  rotation: 0,
  visible: true,
  locked: false,
  opacity: 1,
  blendMode: 'normal',
  strokes: [],
  effects: [],
};
const solid = (color: string) => [{ type: 'solid', color, opacity: 1, visible: true }];

function addFrame(index: number, nodes: Record<string, unknown>): string {
  const id = `node_frame${String(index)}`;
  const childIds: string[] = [];
  for (let shape = 0; shape < SHAPES_PER_FRAME; shape += 1) {
    const childId = `${id}_r${String(shape)}`;
    childIds.push(childId);
    nodes[childId] = {
      id: childId,
      type: 'rectangle',
      name: `Shape ${String(shape)}`,
      parentId: id,
      x: SHAPE_SIZE + shape * SHAPE_PITCH,
      y: SHAPE_SIZE,
      width: SHAPE_SIZE,
      height: SHAPE_SIZE,
      cornerRadius: 8,
      ...base,
      fills: solid(COLORS[shape % COLORS.length] ?? '#000000'),
    };
  }
  nodes[id] = {
    id,
    type: 'frame',
    name: `Screen ${String(index + 1)}`,
    parentId: PAGE_ID,
    x: (index % COLUMNS) * (FRAME_WIDTH + GAP),
    y: Math.floor(index / COLUMNS) * (FRAME_HEIGHT + GAP),
    width: FRAME_WIDTH,
    height: FRAME_HEIGHT,
    cornerRadius: 0,
    clipContent: true,
    layoutGrids: [],
    childIds,
    ...base,
    fills: solid('#ffffff'),
    exportSettings: [{ format: 'png', scale: 2, suffix: '@2x' }],
  };
  return id;
}

export function buildExportQueueDocument(): string {
  const nodes: Record<string, unknown> = {};
  const childIds = Array.from({ length: FRAME_COUNT }, (_, index) => addFrame(index, nodes));
  return JSON.stringify({
    formatVersion: 11,
    type: 'design',
    id: 'doc_queue',
    name: 'Queue sample',
    pages: [{ id: PAGE_ID, name: 'Page 1', childIds }],
    nodes,
    assets: {},
    styles: {},
    variables: { modes: [{ id: 'mode_default', name: 'Default' }], variables: {} },
  });
}
