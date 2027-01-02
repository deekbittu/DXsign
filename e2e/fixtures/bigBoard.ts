// Builds large boards for the Phase 4 speed tests with the app's own board builders: a
// grid of sticky notes with connectors between neighbours, and optionally one shape joined
// to many others (a hub) and an embedded image to reach a file size.
import { createDocument } from '../../src/document/createDocument';
import type { DxhDocument } from '../../src/document/documentModel';
import type { DxhNode, NodeId } from '../../src/document/nodes/nodeTypes';
import { writeDxh } from '../../src/io/writeDxh';
import { createConnector } from '../../src/whiteboard/connectors/connectorActions';
import { settleBoard } from '../../src/whiteboard/settleBoard';
import { createBoardShapeNodes } from '../../src/whiteboard/shapes/boardShapes';
import { createStickyNodes, STICKY_SIZE } from '../../src/whiteboard/stickies/createSticky';

const COLUMNS = 100;
const PITCH = STICKY_SIZE + 60;
const HUB_RADIUS = 900;
const HUB_SIZE = 160;
const SPOKE_SIZE = 120;
const BASE64_BLOCK = 4;

export interface BigBoardOptions {
  readonly stickies: number;
  readonly connectors: number;
  readonly hubSpokes?: number;
  readonly targetBytes?: number;
}

/** Adds nodes (parent first) and fills in each parent's children. */
function addAll(
  nodes: Record<NodeId, DxhNode>,
  pageChildren: NodeId[],
  pageId: string,
  list: DxhNode[],
) {
  for (const node of list) {
    nodes[node.id] = node;
    if (node.parentId === pageId) pageChildren.push(node.id);
    else {
      const parent = nodes[node.parentId] as DxhNode | undefined;
      if (parent && 'childIds' in parent) {
        nodes[parent.id] = { ...parent, childIds: [...parent.childIds, node.id] };
      }
    }
  }
}

function hub(pageId: string, spokes: number, origin: { x: number; y: number }): DxhNode[][] {
  const center = createBoardShapeNodes(
    { parentId: pageId, x: origin.x, y: origin.y, width: HUB_SIZE, height: HUB_SIZE },
    'ellipse',
  );
  const groups: DxhNode[][] = [];
  for (let index = 0; index < spokes; index += 1) {
    const angle = (index / spokes) * Math.PI * 2;
    const x = origin.x + Math.cos(angle) * HUB_RADIUS;
    const y = origin.y + Math.sin(angle) * HUB_RADIUS;
    const spoke = createBoardShapeNodes(
      { parentId: pageId, x, y, width: SPOKE_SIZE, height: SPOKE_SIZE },
      'rectangle',
    );
    groups.push(spoke, [
      createConnector(
        pageId,
        { nodeId: center[0]?.id ?? '', side: 'auto' },
        { nodeId: spoke[0]?.id ?? '', side: 'auto' },
      ),
    ]);
  }
  const named = center.map((node, index) => (index === 0 ? { ...node, name: 'Hub' } : node));
  return [...groups, named];
}

/** A board's .dxh text. The hub's center shape is named "Hub"; one note is "Typing note". */
export function buildBigBoard(options: BigBoardOptions): string {
  const document = createDocument('Big board', 'board');
  const pageId = document.pages[0]?.id ?? '';
  const nodes: Record<NodeId, DxhNode> = {};
  const pageChildren: NodeId[] = [];
  const stickyIds: NodeId[] = [];
  for (let index = 0; index < options.stickies; index += 1) {
    const x = (index % COLUMNS) * PITCH;
    const y = Math.floor(index / COLUMNS) * PITCH;
    const list = createStickyNodes(
      { parentId: pageId, x, y, width: STICKY_SIZE, height: STICKY_SIZE },
      'yellow',
      'Pisa',
    );
    const [frame, body, ...rest] = list as [DxhNode, DxhNode, ...DxhNode[]];
    if (body.type !== 'text') continue;
    addAll(nodes, pageChildren, pageId, [
      { ...frame, name: `Note ${String(index)}` },
      { ...body, characters: `Note ${String(index)}` },
      ...rest,
    ]);
    stickyIds.push(frame.id);
  }
  for (let index = 0; index < options.connectors && index + 1 < stickyIds.length; index += 1) {
    const from = stickyIds[index] ?? '';
    const to = stickyIds[index + 1] ?? '';
    addAll(nodes, pageChildren, pageId, [
      createConnector(pageId, { nodeId: from, side: 'auto' }, { nodeId: to, side: 'auto' }),
    ]);
  }
  if (options.hubSpokes) {
    const origin = { x: -HUB_RADIUS * 2, y: -HUB_RADIUS * 2 };
    const groups = hub(pageId, options.hubSpokes, origin);
    for (const list of groups) addAll(nodes, pageChildren, pageId, list);
  }
  // Added last, so they are at the top of the Layers panel where tests can pick them.
  const typing = createStickyNodes(
    { parentId: pageId, x: 0, y: -PITCH * 2, width: STICKY_SIZE, height: STICKY_SIZE },
    'pink',
    'Pisa',
  ).map((node, index) => (index === 0 ? { ...node, name: 'Typing note' } : node));
  addAll(nodes, pageChildren, pageId, typing);
  const built: DxhDocument = {
    ...document,
    nodes,
    pages: document.pages.map((page) => ({ ...page, childIds: pageChildren })),
  };
  const settled = settleBoard(built, built, Object.keys(nodes));
  const text = writeDxh(settled);
  const missing = (options.targetBytes ?? 0) - text.length;
  if (missing <= 0) return text;
  const data = 'A'.repeat(Math.floor(missing / BASE64_BLOCK) * BASE64_BLOCK);
  const asset = { id: 'asset_padding', name: 'photo.png', mimeType: 'image/png', data };
  return writeDxh({ ...settled, assets: { ...settled.assets, [asset.id]: asset } });
}
