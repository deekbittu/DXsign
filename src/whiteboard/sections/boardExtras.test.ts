// Checks sections, stamps and ink: a new section takes in what lies inside it, dragged
// elements go into and out of sections, stamps are built, signed and switched undoably,
// a stamp is picked whole, and a board with all three opens from the file it was saved to.
import { insertNodesCommand } from '../../document/commands/insertNodes';
import { updateNodesCommand } from '../../document/commands/updateNodes';
import { createDocument } from '../../document/createDocument';
import type { DxhDocument } from '../../document/documentModel';
import type { FrameNode, VectorNode } from '../../document/nodes/nodeTypes';
import { createId } from '../../document/createId';
import { defaultBaseFields } from '../../document/nodes/createNode';
import { readDxh } from '../../io/readDxh';
import { writeDxh } from '../../io/writeDxh';
import { wholeElementOf } from '../model/textHolders';
import { createStickyNodes } from '../stickies/createSticky';
import { createStampNodes, STAMP_COLORS, withStampKind } from '../stamps/stamps';
import { adoptLayers, createSection, isSection, updateSectionMembership } from './sections';

function board() {
  const document = createDocument('Retro', 'board');
  return { document, pageId: document.pages[0]?.id ?? '' };
}

function withSectionAndNote() {
  const { document, pageId } = board();
  const note = createStickyNodes(
    { parentId: pageId, x: 50, y: 50, width: 200, height: 200 },
    'yellow',
    '',
  );
  const outside = createStickyNodes(
    { parentId: pageId, x: 900, y: 50, width: 200, height: 200 },
    'blue',
    '',
  );
  const section = createSection({ parentId: pageId, x: 0, y: 0, width: 600, height: 400 });
  const filled = insertNodesCommand('', [...note, ...outside, section]).do(document);
  return {
    document: adoptLayers(filled, section.id),
    pageId,
    noteId: note[0]?.id ?? '',
    outsideId: outside[0]?.id ?? '',
    sectionId: section.id,
  };
}

function moved(document: DxhDocument, id: string, x: number, y: number) {
  return updateNodesCommand('', { [id]: { x, y } }).do(document);
}

describe('sections', () => {
  it('takes in the elements inside it when drawn', () => {
    const { document, noteId, outsideId, sectionId, pageId } = withSectionAndNote();
    expect(document.nodes[noteId]?.parentId).toBe(sectionId);
    expect(document.nodes[outsideId]?.parentId).toBe(pageId);
    expect(isSection(document.nodes[sectionId])).toBe(true);
  });

  it('moves a dragged note into a section and back out', () => {
    const { document, outsideId, sectionId, pageId } = withSectionAndNote();
    const inside = updateSectionMembership(moved(document, outsideId, 300, 100), pageId, [
      outsideId,
    ]);
    expect(inside.nodes[outsideId]?.parentId).toBe(sectionId);
    const note = inside.nodes[outsideId];
    const outX = 2000 - (inside.nodes[sectionId]?.x ?? 0);
    const out = updateSectionMembership(moved(inside, outsideId, outX, note?.y ?? 0), pageId, [
      outsideId,
    ]);
    expect(out.nodes[outsideId]?.parentId).toBe(pageId);
    expect(out.nodes[outsideId]?.x).toBe(2000);
  });
});

describe('stamps', () => {
  it('builds a signed stamp centered on the click and switches its kind', () => {
    const { document, pageId } = board();
    const nodes = createStampNodes(pageId, { x: 100, y: 100 }, 'heart', ' Pisa ');
    const [stamp] = nodes as [FrameNode];
    expect(stamp).toMatchObject({ x: 80, y: 80, stamp: { kind: 'heart', author: 'Pisa' } });
    const placed = insertNodesCommand('', nodes).do(document);
    const switched = withStampKind(placed, stamp, 'star');
    const after = switched.nodes[stamp.id] as FrameNode;
    expect(after.stamp?.kind).toBe('star');
    expect(after.fills[0]).toMatchObject({ color: STAMP_COLORS.star });
    expect(after.childIds).toHaveLength(1);
    expect(switched.nodes[stamp.childIds[0] ?? '']).toBeUndefined();
  });

  it('leaves out the author when no name is set, and is picked whole', () => {
    const { document, pageId } = board();
    for (const kind of ['thumbsUp', 'check', 'question', 'plusOne'] as const) {
      const nodes = createStampNodes(pageId, { x: 0, y: 0 }, kind, '');
      const placed = insertNodesCommand('', nodes).do(document);
      const [stamp, symbol] = nodes;
      expect((stamp as FrameNode).stamp).toEqual({ kind });
      expect(wholeElementOf(placed, symbol)?.id).toBe(stamp?.id);
    }
  });
});

describe('board extras in files', () => {
  it('opens a board with a section, stamp and ink from its saved file', () => {
    const { document, pageId, sectionId } = withSectionAndNote();
    const stamp = createStampNodes(pageId, { x: 700, y: 700 }, 'check', 'Pisa');
    const ink: VectorNode = {
      id: createId('node'),
      type: 'vector',
      name: 'Highlighter',
      parentId: pageId,
      x: 0,
      y: 500,
      width: 100,
      height: 10,
      ...defaultBaseFields(null),
      fillRule: 'nonzero',
      paths: [
        {
          closed: false,
          points: [
            { x: 0, y: 0 },
            { x: 100, y: 10 },
          ],
        },
      ],
      ink: { brush: 'highlighter' },
    };
    const full = insertNodesCommand('', [...stamp, ink]).do(document);
    const text = writeDxh(full);
    const result = readDxh(text);
    if (!result.ok) throw new Error('board did not open');
    expect(writeDxh(result.document)).toBe(text);
    expect(isSection(result.document.nodes[sectionId])).toBe(true);
    expect(result.document.nodes[ink.id]).toMatchObject({ ink: { brush: 'highlighter' } });
    expect(result.document.nodes[stamp[0]?.id ?? '']).toMatchObject({ stamp: { kind: 'check' } });
  });
});
