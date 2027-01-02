// Tests the table panel, voting and the timer: changing a table's rows, starting and
// ending voting with the results and votes left, clearing votes, and running, pausing,
// resetting and finishing the timer with its toast.
import { act, fireEvent, render, screen, within } from '@testing-library/react';
import { Provider, defaultTheme } from '@adobe/react-spectrum';
import type { ReactNode } from 'react';
import { insertNodesCommand } from '../../document/commands/insertNodes';
import { createDocument } from '../../document/createDocument';
import { useDocumentStore } from '../../document/documentStore';
import type { DxhNode, FrameNode } from '../../document/nodes/nodeTypes';
import { useEditorStore } from '../../editor/editorStore';
import { runCommand } from '../../editor/tools/editorContext';
import { useBoardStore } from '../../whiteboard/editing/boardStore';
import { createStickyNodes } from '../../whiteboard/stickies/createSticky';
import { createTableNodes } from '../../whiteboard/tables/tables';
import { useTimerStore } from '../../whiteboard/timer/timerStore';
import { useVotingStore } from '../../whiteboard/voting/votingStore';
import { messages } from '../messages';
import * as problems from '../feedback/problems';
import { TablePanel } from './TablePanel';
import { TimerButton } from './TimerButton';
import { VotingButton } from './VotingButton';

const text = messages.whiteboard;

function show(children: ReactNode) {
  return render(<Provider theme={defaultTheme}>{children}</Provider>);
}

function openBoardWith(nodes: DxhNode[]): string {
  const document = createDocument('Ideas', 'board');
  const pageId = document.pages[0]?.id ?? '';
  useDocumentStore.getState().loadDocument(document);
  useEditorStore.getState().reset(pageId);
  const placed = nodes.map((node) => (node.parentId === '' ? { ...node, parentId: pageId } : node));
  act(() => {
    runCommand(insertNodesCommand('', placed));
  });
  return placed[0]?.id ?? '';
}

const nodeById = (id: string) =>
  useDocumentStore.getState().history.document.nodes[id] as FrameNode;

describe('board session panels', () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  it('changes how many rows a table has', () => {
    const id = openBoardWith(createTableNodes({ parentId: '', x: 0, y: 0 }));
    show(<TablePanel table={nodeById(id)} />);
    expect(screen.getByText(text.tableSection)).toBeInTheDocument();
    expect(screen.getByRole('textbox', { name: text.tableColumns })).toBeInTheDocument();
    const rows = screen.getByRole('textbox', { name: text.tableRows });
    fireEvent.change(rows, { target: { value: '5' } });
    fireEvent.blur(rows);
    expect(nodeById(id).boardTable).toEqual({ rows: 5, columns: 3 });
  });

  it('starts voting, lists results, clears votes and ends voting', () => {
    const sticky = createStickyNodes(
      { parentId: '', x: 0, y: 0, width: 200, height: 200 },
      'yellow',
      '',
    );
    const voted = { ...(sticky[0] as FrameNode), name: 'Ship it', votes: ['Pisa'] };
    openBoardWith([voted, ...sticky.slice(1)]);
    useBoardStore.setState({ authorName: 'Pisa' });
    useVotingStore.setState({ voter: '', active: false, votesEach: 3 });
    show(<VotingButton />);
    fireEvent.click(screen.getByRole('button', { name: text.voting.open }));
    const dialog = within(screen.getByRole('dialog'));
    expect(dialog.getByText('Ship it')).toBeInTheDocument();
    expect(dialog.getByText(text.voting.voteCount(1))).toBeInTheDocument();
    expect(dialog.getByText(text.voting.results)).toBeInTheDocument();
    fireEvent.click(dialog.getByRole('button', { name: text.voting.start }));
    expect(useEditorStore.getState().tool).toBe('vote');
    expect(dialog.getByRole('textbox', { name: text.voting.votingAs })).toHaveValue('Pisa');
    expect(dialog.getByText(new RegExp(text.voting.votesLeft(2)))).toBeInTheDocument();
    expect(dialog.getByRole('textbox', { name: text.voting.votesEach })).toBeInTheDocument();
    fireEvent.click(dialog.getByRole('button', { name: text.voting.clear }));
    expect(dialog.getByText(text.voting.noVotes)).toBeInTheDocument();
    fireEvent.change(dialog.getByRole('textbox', { name: text.voting.votingAs }), {
      target: { value: '' },
    });
    expect(dialog.getByText(text.voting.needName)).toBeInTheDocument();
    fireEvent.click(dialog.getByRole('button', { name: text.voting.end }));
    expect(useVotingStore.getState().active).toBe(false);
  });

  it('says when someone has used all their votes', () => {
    const sticky = createStickyNodes(
      { parentId: '', x: 0, y: 0, width: 200, height: 200 },
      'yellow',
      '',
    );
    openBoardWith([{ ...(sticky[0] as FrameNode), votes: ['Ravi'] }, ...sticky.slice(1)]);
    useVotingStore.setState({ voter: 'Ravi', active: true, votesEach: 1 });
    show(<VotingButton />);
    fireEvent.click(screen.getByRole('button', { name: text.voting.open }));
    expect(screen.getByText(text.voting.outOfVotes)).toBeInTheDocument();
  });

  it('runs, pauses, resets and finishes the timer', () => {
    vi.useFakeTimers();
    const toast = vi.spyOn(problems, 'showInfoToast').mockImplementation(() => undefined);
    useTimerStore.setState({ minutes: 1, status: 'idle', muted: true });
    show(<TimerButton />);
    fireEvent.click(screen.getByRole('button', { name: text.timer.open }));
    expect(screen.getByText(text.timer.title)).toBeInTheDocument();
    expect(screen.getByText(text.timer.timeLeft('1:00'))).toBeInTheDocument();
    expect(screen.getByRole('switch', { name: text.timer.mute })).toBeChecked();
    expect(screen.getByRole('textbox', { name: text.timer.minutes })).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: text.timer.start }));
    fireEvent.click(screen.getByRole('button', { name: text.timer.pause }));
    expect(useTimerStore.getState().status).toBe('paused');
    fireEvent.click(screen.getByRole('button', { name: text.timer.resume }));
    fireEvent.click(screen.getByRole('button', { name: text.timer.reset }));
    // Reset turns itself off, so the focus moves to Start and Escape still closes.
    expect(screen.getByRole('button', { name: text.timer.start })).toHaveFocus();
    expect(useTimerStore.getState().status).toBe('idle');
    fireEvent.click(screen.getByRole('button', { name: text.timer.start }));
    act(() => {
      vi.advanceTimersByTime(61_000);
    });
    expect(useTimerStore.getState().status).toBe('idle');
    expect(toast).toHaveBeenCalledWith(text.timer.timeUp);
  });
});
