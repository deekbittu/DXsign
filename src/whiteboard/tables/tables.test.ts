// Checks board tables, votes and the timer: a table lays out its cells to fill it, grows
// and shrinks by whole rows and columns, finds the cell under a point and is picked
// whole; votes are added, taken back, counted and cleared; the timer counts down, pauses
// and resumes; and a board with a voted table note opens from its saved file.
import { insertNodesCommand } from '../../document/commands/insertNodes';
import { updateNodesCommand } from '../../document/commands/updateNodes';
import { createDocument } from '../../document/createDocument';
import type { DxhDocument } from '../../document/documentModel';
import type { FrameNode } from '../../document/nodes/nodeTypes';
import { readDxh } from '../../io/readDxh';
import { writeDxh } from '../../io/writeDxh';
import { settleBoard } from '../settleBoard';
import { wholeElementOf } from '../model/textHolders';
import { createStickyNodes } from '../stickies/createSticky';
import { clockText, timeLeft } from '../timer/timerStore';
import { votedElements, votesUsed, withoutAllVotes, withoutVote, withVote } from '../voting/votes';
import {
  cellAt,
  createTableNodes,
  TABLE_CELL_HEIGHT,
  TABLE_CELL_WIDTH,
  withTableSize,
} from './tables';

function withTable() {
  const document = createDocument('Plan', 'board');
  const pageId = document.pages[0]?.id ?? '';
  const nodes = createTableNodes({ parentId: pageId, x: 100, y: 100 });
  const placed = insertNodesCommand('', nodes).do(document);
  const ids = nodes.map((node) => node.id);
  return { document: settleBoard(document, placed, ids), tableId: nodes[0]?.id ?? '' };
}

function tableIn(document: DxhDocument, id: string): FrameNode {
  const node = document.nodes[id];
  if (node?.type !== 'frame') throw new Error('not a table');
  return node;
}

describe('board tables', () => {
  it('lays out a 3 × 3 grid with a header row and follows a resize', () => {
    const { document, tableId } = withTable();
    const table = tableIn(document, tableId);
    expect(table.childIds).toHaveLength(9);
    const last = tableIn(document, table.childIds[8] ?? '');
    expect(last).toMatchObject({ x: TABLE_CELL_WIDTH * 2, y: TABLE_CELL_HEIGHT * 2 });
    const header = document.nodes[tableIn(document, table.childIds[0] ?? '').childIds[0] ?? ''];
    expect(header).toMatchObject({ fontWeight: 600 });
    const resized = updateNodesCommand('', { [tableId]: { width: 960 } }).do(document);
    const settled = settleBoard(document, resized, [tableId]);
    expect(tableIn(settled, table.childIds[1] ?? '').x).toBe(320);
  });

  it('grows and shrinks by whole rows and columns, keeping typed cells', () => {
    const { document, tableId } = withTable();
    const table = tableIn(document, tableId);
    const grown = withTableSize(document, table, 4, 2);
    const after = tableIn(grown, tableId);
    expect(after.boardTable).toEqual({ rows: 4, columns: 2 });
    expect(after.childIds).toHaveLength(8);
    expect(after.childIds[0]).toBe(table.childIds[0]);
    expect(after).toMatchObject({ width: TABLE_CELL_WIDTH * 2, height: TABLE_CELL_HEIGHT * 4 });
    expect(grown.nodes[table.childIds[2] ?? '']).toBeUndefined();
    expect(withTableSize(document, table, 3, 3)).toBe(document);
  });

  it('finds the cell under a point and is picked whole from a cell text', () => {
    const { document, tableId } = withTable();
    const table = tableIn(document, tableId);
    expect(cellAt(document, table, { x: 100 + 200, y: 100 + 60 })).toBe(table.childIds[4]);
    expect(cellAt(document, table, undefined)).toBe(table.childIds[0]);
    const text = document.nodes[tableIn(document, table.childIds[4] ?? '').childIds[0] ?? ''];
    expect(wholeElementOf(document, text)?.id).toBe(tableId);
  });
});

describe('votes', () => {
  it('adds, takes back, counts and clears votes, and saves them', () => {
    const document = createDocument('Vote', 'board');
    const pageId = document.pages[0]?.id ?? '';
    const nodes = createStickyNodes(
      { parentId: pageId, x: 0, y: 0, width: 200, height: 200 },
      'pink',
      '',
    );
    const note = nodes[0] as FrameNode;
    const once = { ...note, votes: withVote(note, 'Ravi') };
    const twice = { ...note, votes: withVote(once, 'Pisa') };
    const votes = withVote(twice, 'Pisa');
    expect(votes).toEqual(['Ravi', 'Pisa', 'Pisa']);
    expect(withoutVote({ ...note, votes }, 'Ravi')).toEqual(['Pisa', 'Pisa']);
    expect(withoutVote(note, 'Ravi')).toBeNull();
    const voted = insertNodesCommand('', [{ ...note, votes }, ...nodes.slice(1)]).do(document);
    expect(votesUsed(voted, 'Pisa')).toBe(2);
    expect(votedElements(voted).map((each) => each.id)).toEqual([note.id]);
    const result = readDxh(writeDxh(voted));
    expect(result.ok && result.document.nodes[note.id]).toMatchObject({ votes });
    expect(votedElements(withoutAllVotes(voted))).toEqual([]);
  });
});

describe('timer', () => {
  const base = { minutes: 5, endsAt: 0, pausedLeft: 0 };
  it('counts down, pauses and shows minutes and seconds', () => {
    expect(timeLeft({ ...base, status: 'idle' }, 0)).toBe(300_000);
    expect(timeLeft({ ...base, status: 'running', endsAt: 100_000 }, 40_000)).toBe(60_000);
    expect(timeLeft({ ...base, status: 'running', endsAt: 100_000 }, 200_000)).toBe(0);
    expect(timeLeft({ ...base, status: 'paused', pausedLeft: 1234 }, 999_999)).toBe(1234);
    expect(clockText(65_001)).toBe('1:06');
    expect(clockText(0)).toBe('0:00');
  });
});
