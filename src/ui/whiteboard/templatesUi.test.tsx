// Tests the Templates dialog: the empty board's Use a template button opens it, each
// template is described, inserting one adds it and closes the dialog, and Close templates
// closes it.
import { act, fireEvent, render, screen } from '@testing-library/react';
import { Provider, defaultTheme } from '@adobe/react-spectrum';
import { createDocument } from '../../document/createDocument';
import { useDocumentStore } from '../../document/documentStore';
import { useEditorStore } from '../../editor/editorStore';
import { messages } from '../messages';
import { BoardEmptyState } from './BoardEmptyState';
import { TemplatesDialog, useTemplatesDialogStore } from './TemplatesDialog';

const text = messages.whiteboard.templates;

function openBoard() {
  const document = createDocument('Ideas', 'board');
  useDocumentStore.getState().loadDocument(document);
  useEditorStore.getState().reset(document.pages[0]?.id ?? '');
  useEditorStore.getState().setViewport({ width: 800, height: 600 });
}

function showBoard() {
  return render(
    <Provider theme={defaultTheme}>
      <BoardEmptyState />
      <TemplatesDialog />
    </Provider>,
  );
}

describe('templates dialog', () => {
  it('opens from the empty board and inserts a template', () => {
    openBoard();
    showBoard();
    fireEvent.click(
      screen.getByRole('button', { name: messages.whiteboard.emptyBoard.useTemplate }),
    );
    expect(screen.getByRole('heading', { name: text.title })).toBeInTheDocument();
    for (const id of ['brainstorm', 'retro', 'flowchart', 'journey'] as const) {
      expect(screen.getByText(text[id].about)).toBeInTheDocument();
    }
    fireEvent.click(screen.getByRole('button', { name: text.insert(text.retro.name) }));
    expect(useTemplatesDialogStore.getState().isOpen).toBe(false);
    const names = Object.values(useDocumentStore.getState().history.document.nodes).map(
      (node) => node.name,
    );
    expect(names).toContain(text.retro.wentWell);
    expect(useEditorStore.getState().selectedIds).toHaveLength(3);
    expect(useDocumentStore.getState().history.undoStack.at(-1)?.label).toBe(
      messages.commands.insertTemplate(text.retro.name),
    );
  });

  it('closes without adding anything', () => {
    openBoard();
    showBoard();
    act(() => {
      useTemplatesDialogStore.getState().setOpen(true);
    });
    fireEvent.click(screen.getByRole('button', { name: text.close }));
    expect(useTemplatesDialogStore.getState().isOpen).toBe(false);
  });
});
