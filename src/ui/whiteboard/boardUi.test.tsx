// Tests the board's own panels: the empty board message and its Add sticky note button,
// the + buttons around a selected note, the Sticky note section (color and author) and
// Settings → Whiteboard.
import { act, fireEvent, render, screen } from '@testing-library/react';
import { Provider, defaultTheme } from '@adobe/react-spectrum';
import type { ReactNode } from 'react';
import { createDocument } from '../../document/createDocument';
import { useDocumentStore } from '../../document/documentStore';
import { useEditorStore } from '../../editor/editorStore';
import { finishTextEditing } from '../../editor/text/textEditing';
import { useBoardStore } from '../../whiteboard/editing/boardStore';
import { STICKY_COLOR_VALUES } from '../../whiteboard/model/boardTypes';
import { isSticky } from '../../whiteboard/stickies/stickyFit';
import { messages } from '../messages';
import { WhiteboardSettings } from '../settings/WhiteboardSettings';
import { BoardEmptyState } from './BoardEmptyState';
import { StickyAddButtons } from './StickyAddButtons';
import { StickySection } from './StickySection';
import { ShapeSection } from './ShapeSection';
import { ConnectorSection } from './ConnectorSection';
import { insertNodesCommand } from '../../document/commands/insertNodes';
import { runCommand } from '../../editor/tools/editorContext';
import { createBoardShapeNodes, outlineOf } from '../../whiteboard/shapes/boardShapes';
import { createConnector } from '../../whiteboard/connectors/connectorActions';
import type { FrameNode, GroupNode } from '../../document/nodes/nodeTypes';

const text = messages.whiteboard;

function show(children: ReactNode) {
  return render(<Provider theme={defaultTheme}>{children}</Provider>);
}

function openBoard(type: 'board' | 'design' = 'board') {
  const document = createDocument('Ideas', type);
  useDocumentStore.getState().loadDocument(document);
  useEditorStore.getState().reset(document.pages[0]?.id ?? '');
  useEditorStore.getState().setViewport({ width: 800, height: 600 });
}

function stickies() {
  return Object.values(useDocumentStore.getState().history.document.nodes).filter(isSticky);
}

describe('board panels', () => {
  beforeEach(() => {
    useBoardStore.setState({ authorName: 'Pisa', stickyColor: 'yellow' });
  });

  afterEach(() => {
    act(() => {
      finishTextEditing();
    });
  });

  it('says an empty board is empty and adds a sticky note', () => {
    openBoard();
    show(<BoardEmptyState />);
    expect(screen.getByText(text.emptyBoard.title)).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: text.emptyBoard.addSticky }));
    expect(stickies()).toHaveLength(1);
    expect(screen.queryByText(text.emptyBoard.title)).not.toBeInTheDocument();
    expect(useEditorStore.getState().selectedIds).toEqual([stickies()[0]?.id]);
  });

  it('shows no board message on a design', () => {
    openBoard('design');
    show(<BoardEmptyState />);
    expect(screen.queryByText(text.emptyBoard.title)).not.toBeInTheDocument();
  });

  it('adds the next note beside a selected one with a + button', () => {
    openBoard();
    show(<BoardEmptyState />);
    fireEvent.click(screen.getByRole('button', { name: text.emptyBoard.addSticky }));
    act(() => {
      finishTextEditing();
    });
    show(<StickyAddButtons />);
    fireEvent.click(screen.getByRole('button', { name: text.addNextSticky.right }));
    const [first, second] = stickies();
    expect(second?.x).toBe((first?.x ?? 0) + (first?.width ?? 0) + 24);
    expect(second?.y).toBe(first?.y);
  });

  it('shows the author and recolors the selected note', () => {
    openBoard();
    show(<BoardEmptyState />);
    fireEvent.click(screen.getByRole('button', { name: text.emptyBoard.addSticky }));
    const [sticky] = stickies();
    if (!sticky) throw new Error('No note');
    show(<StickySection stickies={[sticky]} />);
    expect(screen.getByText(text.writtenBy('Pisa'))).toBeInTheDocument();
    fireEvent.click(screen.getByRole('option', { name: text.colors.green }));
    expect(stickies()[0]?.fills[0]).toMatchObject({ color: STICKY_COLOR_VALUES.green });
    expect(useBoardStore.getState().stickyColor).toBe('green');
    act(() => {
      useDocumentStore.getState().undo();
    });
    expect(stickies()[0]?.sticky.color).toBe('yellow');
  });

  it('explains notes without an author', () => {
    useBoardStore.setState({ authorName: '' });
    openBoard();
    show(<BoardEmptyState />);
    fireEvent.click(screen.getByRole('button', { name: text.emptyBoard.addSticky }));
    const [sticky] = stickies();
    if (!sticky) throw new Error('No note');
    show(<StickySection stickies={[sticky]} />);
    expect(screen.getByText(text.noAuthor)).toBeInTheDocument();
  });

  it('keeps the name typed in Settings', () => {
    show(<WhiteboardSettings />);
    const field = screen.getByRole('textbox', { name: messages.settings.authorNameLabel });
    fireEvent.change(field, { target: { value: 'Dev' } });
    expect(useBoardStore.getState().authorName).toBe('Dev');
    expect(screen.getByText(messages.settings.authorNameHelp)).toBeInTheDocument();
  });

  it('changes a shape outline and fill', () => {
    openBoard();
    const pageId = useEditorStore.getState().currentPageId ?? '';
    const nodes = createBoardShapeNodes(
      { parentId: pageId, x: 0, y: 0, width: 100, height: 100 },
      'rectangle',
    );
    act(() => {
      runCommand(insertNodesCommand('', nodes));
      useEditorStore.getState().select([nodes[0]?.id ?? '']);
    });
    const shape = () =>
      useDocumentStore.getState().history.document.nodes[nodes[0]?.id ?? ''] as FrameNode;
    show(<ShapeSection shapes={[shape()]} />);
    expect(screen.getByText(text.shapeSection)).toBeInTheDocument();
    fireEvent.click(screen.getAllByRole('option')[2] as HTMLElement);
    const outline = outlineOf(useDocumentStore.getState().history.document, shape());
    expect(outline?.fills[0]).toMatchObject({ color: STICKY_COLOR_VALUES.yellow });
  });

  it('changes a connector path, arrows and label', () => {
    openBoard();
    const pageId = useEditorStore.getState().currentPageId ?? '';
    const connector = createConnector(pageId, { x: 0, y: 0 }, { x: 100, y: 100 });
    act(() => {
      runCommand(insertNodesCommand('', [connector]));
      useEditorStore.getState().select([connector.id]);
    });
    const current = () =>
      useDocumentStore.getState().history.document.nodes[connector.id] as GroupNode;
    show(<ConnectorSection connectors={[current()]} />);
    fireEvent.click(screen.getByRole('checkbox', { name: text.startArrowLabel }));
    expect(current().connector?.startArrow).toBe(true);
    const field = screen.getByRole('textbox', { name: text.connectorText });
    fireEvent.change(field, { target: { value: 'Yes' } });
    fireEvent.blur(field);
    expect(current().connector?.label).toBe('Yes');
    expect(screen.getAllByText(text.routeLabel).length).toBeGreaterThan(0);
    expect(screen.getByText(text.endArrowLabel)).toBeInTheDocument();
  });
});
