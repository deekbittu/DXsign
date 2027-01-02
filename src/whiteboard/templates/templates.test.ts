// Checks the templates and copying between boards and designs: every template is added
// in one quick step with its text in place and its connectors joined; board elements
// pasted into a design lose their board settings; and a copied connector joins the
// copies of its layers.
import { insertNodesCommand } from '../../document/commands/insertNodes';
import { createDocument } from '../../document/createDocument';
import type { DxhNode } from '../../document/nodes/nodeTypes';
import { copyLayers, pasteLayers } from '../../editor/clipboard/clipboardData';
import { asPlainLayers } from '../clipboard/boardClipboard';
import { createId } from '../../document/createId';
import { messages } from '../../ui/messages';
import { buildTemplate, TEMPLATE_IDS } from './templates';

const INSERT_BUDGET_MS = 500;

function boardWith(id: (typeof TEMPLATE_IDS)[number]) {
  const document = createDocument('Session', 'board');
  const pageId = document.pages[0]?.id ?? '';
  const nodes = buildTemplate(id, pageId);
  const started = performance.now();
  const filled = insertNodesCommand('', nodes).do(document);
  return { document: filled, pageId, nodes, took: performance.now() - started };
}

const texts = (nodes: readonly (DxhNode | undefined)[]) =>
  nodes.flatMap((node) => (node?.type === 'text' && node.characters ? [node.characters] : []));

describe('board templates', () => {
  it.each(TEMPLATE_IDS)('adds the %s template quickly with its text', (id) => {
    const { document, took } = boardWith(id);
    expect(took).toBeLessThan(INSERT_BUDGET_MS);
    expect(texts(Object.values(document.nodes)).length).toBeGreaterThan(2);
  });

  it('joins the flowchart boxes with labeled connectors', () => {
    const { document } = boardWith('flowchart');
    const connectors = Object.values(document.nodes).filter(
      (node) => node.type === 'group' && node.connector,
    );
    expect(connectors).toHaveLength(5);
    const labels = texts(Object.values(document.nodes));
    const t = messages.whiteboard.templates.flowchart;
    expect(labels).toEqual(expect.arrayContaining([t.yes, t.no, t.start, t.end]));
    const built = connectors.every((node) => node.type === 'group' && node.childIds.length > 0);
    expect(built).toBe(true);
  });

  it('puts retro starter notes in their sections and fills the journey table', () => {
    const retro = boardWith('retro');
    const sections = Object.values(retro.document.nodes).filter(
      (node) => node.type === 'frame' && node.section,
    );
    expect(sections.map((node) => node.name)).toEqual([
      messages.whiteboard.templates.retro.wentWell,
      messages.whiteboard.templates.retro.toImprove,
      messages.whiteboard.templates.retro.actions,
    ]);
    const journey = boardWith('journey');
    const table = Object.values(journey.document.nodes).find(
      (node) => node.type === 'frame' && node.boardTable,
    );
    expect(table?.type === 'frame' && table.boardTable).toEqual({ rows: 5, columns: 5 });
    expect(texts(Object.values(journey.document.nodes))).toContain('Discover');
  });
});

describe('copying between boards and designs', () => {
  it('pastes board elements into a design as plain layers', () => {
    const { document, nodes } = boardWith('flowchart');
    const ids = nodes
      .filter((node) => node.parentId === document.pages[0]?.id)
      .map((node) => node.id);
    const data = copyLayers(document, ids);
    if (!data) throw new Error('nothing copied');
    const plain = asPlainLayers(data);
    const all = plain.layers.flatMap((layer) => layer.nodes);
    expect(all.some((node) => 'boardShape' in node || 'connector' in node)).toBe(false);
    expect(all.length).toBe(data.layers.flatMap((layer) => layer.nodes).length);
  });

  it('joins a copied connector to the copies of its shapes', () => {
    const { document, nodes, pageId } = boardWith('flowchart');
    const ids = nodes.filter((node) => node.parentId === pageId).map((node) => node.id);
    const data = copyLayers(document, ids);
    if (!data) throw new Error('nothing copied');
    const pasted = pasteLayers(document, data, { parentId: pageId, offset: { x: 0, y: 500 } }, () =>
      createId('node'),
    );
    const copies = new Set(pasted.rootIds);
    const connector = pasted.rootIds
      .map((id) => pasted.document.nodes[id])
      .find((node) => node?.type === 'group' && node.connector);
    const start = connector?.type === 'group' ? connector.connector?.start : undefined;
    expect(start && 'nodeId' in start && copies.has(start.nodeId)).toBe(true);
  });
});
