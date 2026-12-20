// Builds a valid .dxh file of a chosen size for performance tests: 1,000 frames of
// rectangles and text layers, plus one embedded image, like a large real design.
const FRAME_COUNT = 1000;
const IMAGE_SHARE = 0.4;
const BYTES_PER_LAYER = 280;
const PAGE_ID = 'page_perf';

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
    set.nodes[id] =
      index % 4 === 0
        ? {
            id,
            type: 'text',
            name: `Label ${String(index)}`,
            parentId: frameId,
            x: index,
            y: index * 2,
            characters: `Text layer ${String(index)} in frame ${String(frameIndex)}`,
            fontSize: 14,
          }
        : {
            id,
            type: 'rectangle',
            name: `Rectangle ${String(index)}`,
            parentId: frameId,
            x: index * 3,
            y: index,
            width: 120,
            height: 48,
            fill: '#0e9f9a',
            cornerRadius: 4,
          };
  }
  set.nodes[frameId] = {
    id: frameId,
    type: 'frame',
    name: `Frame ${String(frameIndex)}`,
    parentId: PAGE_ID,
    x: frameIndex * 1500,
    y: 0,
    width: 1440,
    height: 1024,
    childIds,
  };
  set.childIds.push(frameId);
}

/** Returns .dxh text of roughly `targetBytes`. */
export function buildLargeDocument(targetBytes: number): string {
  const layerBytes = targetBytes * (1 - IMAGE_SHARE);
  const layersPerFrame = Math.max(1, Math.round(layerBytes / BYTES_PER_LAYER / FRAME_COUNT));
  const set: LayerSet = { childIds: [], nodes: {} };
  for (let frame = 0; frame < FRAME_COUNT; frame += 1) addFrame(set, frame, layersPerFrame);
  const imageData = 'A'.repeat(Math.floor((targetBytes * IMAGE_SHARE) / 4) * 4);
  const document = {
    formatVersion: 1,
    type: 'design',
    id: 'doc_perf',
    name: 'Large design',
    pages: [{ id: PAGE_ID, name: 'Page 1', childIds: set.childIds }],
    nodes: set.nodes,
    assets: {
      asset_photo: { id: 'asset_photo', name: 'photo.png', mimeType: 'image/png', data: imageData },
    },
  };
  return JSON.stringify(document, null, 2);
}
