// Tests the section, stamp and ink panels: renaming and recoloring a section, switching a
// stamp and showing who stamped it, and picking the next stamp and ink colors.
import { act, fireEvent, render, screen } from '@testing-library/react';
import { Provider, defaultTheme } from '@adobe/react-spectrum';
import type { ReactNode } from 'react';
import { insertNodesCommand } from '../../document/commands/insertNodes';
import { createDocument } from '../../document/createDocument';
import { useDocumentStore } from '../../document/documentStore';
import type { FrameNode } from '../../document/nodes/nodeTypes';
import { useEditorStore } from '../../editor/editorStore';
import { runCommand } from '../../editor/tools/editorContext';
import { useBoardStore } from '../../whiteboard/editing/boardStore';
import { HIGHLIGHT_COLORS, INK_COLORS, SOFT_COLORS } from '../../whiteboard/model/boardTypes';
import { createSection } from '../../whiteboard/sections/sections';
import { createStampNodes } from '../../whiteboard/stamps/stamps';
import { messages } from '../messages';
import { InkToolPanel } from './InkToolPanel';
import { SectionPanel } from './SectionPanel';
import { StampPanel, StampToolPanel } from './StampPanel';

const text = messages.whiteboard;

function show(children: ReactNode) {
  return render(<Provider theme={defaultTheme}>{children}</Provider>);
}

function placed(nodes: FrameNode[]): () => FrameNode {
  const document = createDocument('Ideas', 'board');
  useDocumentStore.getState().loadDocument(document);
  useEditorStore.getState().reset(document.pages[0]?.id ?? '');
  const pageId = document.pages[0]?.id ?? '';
  const withPage = nodes.map((node) => ({ ...node, parentId: pageId }));
  const id = withPage[0]?.id ?? '';
  act(() => {
    runCommand(insertNodesCommand('', withPage));
    useEditorStore.getState().select([id]);
  });
  return () => useDocumentStore.getState().history.document.nodes[id] as FrameNode;
}

describe('board extra panels', () => {
  it('renames and recolors a section', () => {
    const current = placed([createSection({ parentId: '', x: 0, y: 0, width: 300, height: 200 })]);
    expect(current().name).toBe(text.sectionName);
    show(<SectionPanel sections={[current()]} />);
    expect(screen.getByText(text.sectionSection)).toBeInTheDocument();
    const field = screen.getByRole('textbox', { name: text.sectionTitle });
    fireEvent.change(field, { target: { value: 'Went well' } });
    fireEvent.blur(field);
    expect(current().name).toBe('Went well');
    fireEvent.click(screen.getAllByRole('option')[0] as HTMLElement);
    expect(current().section?.color).toBe(SOFT_COLORS[0]);
  });

  it('switches a stamp and shows who stamped it', () => {
    const nodes = createStampNodes('', { x: 0, y: 0 }, 'heart', 'Pisa') as FrameNode[];
    const current = placed(nodes.slice(0, 1));
    show(<StampPanel stamps={[current()]} />);
    expect(screen.getByText(text.stampedBy('Pisa'))).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: new RegExp(text.stampLabel) }));
    fireEvent.click(screen.getByRole('option', { name: text.stampNames.star }));
    expect(current().stamp?.kind).toBe('star');
    expect(current().name).toBe(text.stampNames.star);
  });

  it('picks the next stamp while the stamp tool is on', () => {
    show(<StampToolPanel />);
    expect(screen.getByText(text.stampHint)).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: new RegExp(text.stampLabel) }));
    fireEvent.click(screen.getByRole('option', { name: text.stampNames.question }));
    expect(useBoardStore.getState().stampKind).toBe('question');
  });

  it('picks marker and highlighter colors', () => {
    const { unmount } = show(<InkToolPanel brush="marker" />);
    expect(screen.getByText(text.markerName)).toBeInTheDocument();
    expect(screen.getByText(text.inkHint)).toBeInTheDocument();
    fireEvent.click(screen.getAllByRole('option')[1] as HTMLElement);
    expect(useBoardStore.getState().markerColor).toBe(INK_COLORS[1]);
    unmount();
    show(<InkToolPanel brush="highlighter" />);
    expect(screen.getByText(text.highlighterName)).toBeInTheDocument();
    fireEvent.click(screen.getAllByRole('option')[2] as HTMLElement);
    expect(useBoardStore.getState().highlighterColor).toBe(HIGHLIGHT_COLORS[2]);
  });
});
