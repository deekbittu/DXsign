// Builds a version 2 .dxh design with 10,000 rectangles in 100 frames, laid out in a grid,
// for the pan and zoom speed test. With links, that many rectangles (one per frame, in
// order) link to the next frame, so Prototype mode draws that many arrows.
const FRAME_COLUMNS = 10;
const FRAME_ROWS = 10;
const LAYERS_PER_SIDE = 10;
const FRAME_SIZE = 500;
const FRAME_GAP = 100;
const LAYER_SIZE = 40;
const LAYER_PITCH = 50;
const LAYER_COLORS = ['#0e9f9a', '#e2725b', '#4f6bed', '#f2b84b'] as const;
const PAGE_ID = 'page_many';
export const MANY_LAYERS_COUNT = FRAME_COLUMNS * FRAME_ROWS * LAYERS_PER_SIDE * LAYERS_PER_SIDE;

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

function linkTo(destinationId: string) {
  return [
    {
      id: `link_${destinationId}`,
      trigger: { type: 'click' },
      action: { type: 'navigate', destinationId },
      transition: { type: 'instant', durationMs: 300, easing: { type: 'ease-out' } },
    },
  ];
}

function frameLayers(frameId: string, nodes: Record<string, unknown>): string[] {
  const childIds: string[] = [];
  for (let index = 0; index < LAYERS_PER_SIDE * LAYERS_PER_SIDE; index += 1) {
    const id = `${frameId}_r${String(index)}`;
    childIds.push(id);
    nodes[id] = {
      id,
      type: 'rectangle',
      name: `Rectangle ${String(index)}`,
      parentId: frameId,
      x: (index % LAYERS_PER_SIDE) * LAYER_PITCH + LAYER_PITCH - LAYER_SIZE,
      y: Math.floor(index / LAYERS_PER_SIDE) * LAYER_PITCH + LAYER_PITCH - LAYER_SIZE,
      width: LAYER_SIZE,
      height: LAYER_SIZE,
      ...base,
      fills: solid(LAYER_COLORS[index % LAYER_COLORS.length] ?? '#000000'),
    };
  }
  return childIds;
}

function addLinks(nodes: Record<string, unknown>, frameIds: readonly string[], count: number) {
  for (let index = 0; index < count; index += 1) {
    const frame = index % frameIds.length;
    const layer = Math.floor(index / frameIds.length);
    const id = `${frameIds[frame] ?? ''}_r${String(layer)}`;
    const destination = frameIds[(frame + 1) % frameIds.length] ?? '';
    nodes[id] = { ...(nodes[id] as object), reactions: linkTo(destination) };
  }
}

export function buildManyLayersDocument(linkCount = 0): string {
  const nodes: Record<string, unknown> = {};
  const pageChildIds: string[] = [];
  for (let frame = 0; frame < FRAME_COLUMNS * FRAME_ROWS; frame += 1) {
    const id = `node_frame${String(frame)}`;
    pageChildIds.push(id);
    nodes[id] = {
      id,
      type: 'frame',
      name: `Frame ${String(frame)}`,
      parentId: PAGE_ID,
      x: (frame % FRAME_COLUMNS) * (FRAME_SIZE + FRAME_GAP),
      y: Math.floor(frame / FRAME_COLUMNS) * (FRAME_SIZE + FRAME_GAP),
      width: FRAME_SIZE,
      height: FRAME_SIZE,
      ...base,
      fills: solid('#ffffff'),
      clipContent: true,
      childIds: frameLayers(id, nodes),
      layoutGrids: [],
    };
  }
  addLinks(nodes, pageChildIds, linkCount);
  return JSON.stringify({
    formatVersion: 3,
    type: 'design',
    id: 'doc_many',
    name: 'Many layers',
    pages: [{ id: PAGE_ID, name: 'Page 1', childIds: pageChildIds }],
    nodes,
    assets: {},
  });
}
