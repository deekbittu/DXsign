// Checks sticky notes: how a new note is built, how its text is placed and sized to fit,
// that the fit runs inside every command and undoes with it, and recoloring.
import { insertNodesCommand } from '../../document/commands/insertNodes';
import { updateNodesCommand } from '../../document/commands/updateNodes';
import { createDocument } from '../../document/createDocument';
import type { DxhDocument } from '../../document/documentModel';
import type { TextNode } from '../../document/nodes/nodeTypes';
import { setTextMeasurer } from '../../document/nodes/textFit';
import { messages } from '../../ui/messages';
import { STICKY_COLOR_VALUES } from '../model/boardTypes';
import { createStickyNodes, STICKY_SIZE } from './createSticky';
import { recolorSticky, stickyColorFromHex } from './stickyCommands';
import { isSticky, stickyBodyOf, stickyOf } from './stickyFit';

/** Pretend font: each letter is 0.6 × the size wide, lines are 1.2 × the size tall. */
const LETTER_WIDTH = 0.6;
const LINE_HEIGHT = 1.2;

function fakeMeasure(node: TextNode, maxWidth: number | null) {
  const perLine = Math.max(1, Math.floor((maxWidth ?? Infinity) / (node.fontSize * LETTER_WIDTH)));
  const lines = Math.max(1, Math.ceil(node.characters.length / perLine));
  return { width: maxWidth ?? 0, height: lines * node.fontSize * LINE_HEIGHT };
}

function boardWithSticky(author = 'Pisa'): { document: DxhDocument; stickyId: string } {
  const board = createDocument('Ideas', 'board');
  const pageId = board.pages[0]?.id ?? '';
  const nodes = createStickyNodes(
    { parentId: pageId, x: 0, y: 0, width: STICKY_SIZE, height: STICKY_SIZE },
    'blue',
    author,
  );
  const document = insertNodesCommand('', nodes).do(board);
  return { document, stickyId: nodes[0]?.id ?? '' };
}

function bodyOf(document: DxhDocument, stickyId: string): TextNode {
  const sticky = document.nodes[stickyId];
  if (!isSticky(sticky)) throw new Error('not a sticky');
  const body = stickyBodyOf(document, sticky);
  if (!body) throw new Error('no body');
  return body;
}

beforeEach(() => {
  setTextMeasurer(fakeMeasure);
});

afterEach(() => {
  setTextMeasurer(null);
});

describe('sticky notes', () => {
  it('builds a colored frame with text and an author label', () => {
    const { document, stickyId } = boardWithSticky();
    const sticky = document.nodes[stickyId];
    expect(sticky).toMatchObject({
      type: 'frame',
      name: messages.whiteboard.stickyName,
      sticky: { color: 'blue', author: 'Pisa' },
      fills: [{ color: STICKY_COLOR_VALUES.blue }],
    });
    const [, labelId] = isSticky(sticky) ? sticky.childIds : [];
    expect(document.nodes[labelId ?? '']).toMatchObject({ characters: 'Pisa', locked: true });
  });

  it('leaves out the author label when no name is set', () => {
    const { document, stickyId } = boardWithSticky('  ');
    const sticky = document.nodes[stickyId];
    expect(isSticky(sticky) && sticky.childIds).toHaveLength(1);
    expect(isSticky(sticky) && sticky.sticky.author).toBeUndefined();
  });

  it('places the text inside the note, above the author label', () => {
    const { document, stickyId } = boardWithSticky();
    expect(bodyOf(document, stickyId)).toMatchObject({ x: 16, y: 16, width: 168, height: 148 });
  });

  it('shrinks long text to fit and undoes with the edit', () => {
    const { document, stickyId } = boardWithSticky();
    const body = bodyOf(document, stickyId);
    expect(body.fontSize).toBe(32);
    const command = updateNodesCommand('Edit', { [body.id]: { characters: 'word '.repeat(60) } });
    const edited = command.do(document);
    expect(bodyOf(edited, stickyId).fontSize).toBeLessThan(16);
    expect(bodyOf(command.undo(edited), stickyId).fontSize).toBe(32);
  });

  it('refits the text when the note is resized', () => {
    const { document, stickyId } = boardWithSticky();
    const resized = updateNodesCommand('Resize', { [stickyId]: { width: 400 } }).do(document);
    expect(bodyOf(resized, stickyId).width).toBe(368);
  });

  it('finds the note a text layer belongs to', () => {
    const { document, stickyId } = boardWithSticky();
    expect(stickyOf(document, bodyOf(document, stickyId))?.id).toBe(stickyId);
    expect(stickyOf(document, undefined)).toBeNull();
  });

  it('recolors a note and reads colors back from swatches', () => {
    const { document, stickyId } = boardWithSticky();
    const sticky = document.nodes[stickyId];
    if (!sticky) throw new Error('missing');
    expect(recolorSticky(sticky, 'green')).toMatchObject({
      sticky: { color: 'green', author: 'Pisa' },
      fills: [{ color: STICKY_COLOR_VALUES.green }],
    });
    expect(recolorSticky(bodyOf(document, stickyId), 'green')).toBeNull();
    expect(stickyColorFromHex(STICKY_COLOR_VALUES.pink.toUpperCase())).toBe('pink');
    expect(stickyColorFromHex('#123456')).toBeNull();
  });
});
