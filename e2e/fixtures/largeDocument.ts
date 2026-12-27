// Builds a valid version 2 .dxh file of a chosen size for performance tests: 1,000 frames
// in a grid, each filled with rectangles, plus one embedded image, like a large real design.
const FRAME_COUNT = 1000;
const FRAME_COLUMNS = 40;
const FRAME_WIDTH = 1440;
const FRAME_HEIGHT = 1024;
const FRAME_GAP = 160;
const LAYER_COLUMNS = 10;
const LAYER_WIDTH = 120;
const LAYER_HEIGHT = 48;
const LAYER_PITCH_X = 140;
const LAYER_PITCH_Y = 60;
const IMAGE_SHARE = 0.4;
const BYTES_PER_LAYER = 480;
const PAGE_ID = 'page_perf';
const BASE64_BLOCK = 4;

const common = {
  rotation: 0,
  visible: true,
  locked: false,
  opacity: 1,
  cornerRadius: 4,
  blendMode: 'normal',
  strokes: [],
  effects: [],
};
const fill = (color: string) => [{ type: 'solid', color, opacity: 1, visible: true }];

interface LayerSet {
  readonly childIds: string[];
  readonly nodes: Record<string, unknown>;
}

function addFrame(set: LayerSet, frameIndex: number, layersPerFrame: number): void {
  const frameId = `node_frame${String(frameIndex)}`;
  const childIds: string[] = [];
  for (let index = 0; index < layersPerFrame; index += 1) {
    const id = `node_f${String(frameIndex)}_${String(index)}`;
    childIds.push(id);
    set.nodes[id] = {
      id,
      type: 'rectangle',
      name: `Rectangle ${String(index)}`,
      parentId: frameId,
      x: (index % LAYER_COLUMNS) * LAYER_PITCH_X,
      y: Math.floor(index / LAYER_COLUMNS) * LAYER_PITCH_Y,
      width: LAYER_WIDTH,
      height: LAYER_HEIGHT,
      ...common,
      fills: fill('#0e9f9a'),
    };
  }
  set.nodes[frameId] = {
    id: frameId,
    type: 'frame',
    name: `Frame ${String(frameIndex)}`,
    parentId: PAGE_ID,
    x: (frameIndex % FRAME_COLUMNS) * (FRAME_WIDTH + FRAME_GAP),
    y: Math.floor(frameIndex / FRAME_COLUMNS) * (FRAME_HEIGHT + FRAME_GAP),
    width: FRAME_WIDTH,
    height: FRAME_HEIGHT,
    ...common,
    fills: fill('#ffffff'),
    clipContent: true,
    childIds,
    layoutGrids: [],
  };
  set.childIds.push(frameId);
}

/** Returns .dxh text of roughly `targetBytes`. */
export function buildLargeDocument(targetBytes: number): string {
  const layerBytes = targetBytes * (1 - IMAGE_SHARE);
  const layersPerFrame = Math.max(1, Math.round(layerBytes / BYTES_PER_LAYER / FRAME_COUNT));
  const set: LayerSet = { childIds: [], nodes: {} };
  for (let frame = 0; frame < FRAME_COUNT; frame += 1) addFrame(set, frame, layersPerFrame);
  const imageLength = Math.floor((targetBytes * IMAGE_SHARE) / BASE64_BLOCK) * BASE64_BLOCK;
  const document = {
    formatVersion: 3,
    type: 'design',
    id: 'doc_perf',
    name: 'Large design',
    pages: [{ id: PAGE_ID, name: 'Page 1', childIds: set.childIds }],
    nodes: set.nodes,
    assets: {
      asset_photo: {
        id: 'asset_photo',
        name: 'photo.png',
        mimeType: 'image/png',
        data: 'A'.repeat(imageLength),
      },
    },
  };
  return JSON.stringify(document, null, 2);
}
