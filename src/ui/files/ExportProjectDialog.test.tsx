// Tests the Export as React project dialog: the frame count, the empty state when no
// frames are marked ready for dev, and closing it.
import { act, fireEvent, render, screen } from '@testing-library/react';
import { Provider, defaultTheme } from '@adobe/react-spectrum';
import { beforeEach, describe, expect, it } from 'vitest';
import { useDocumentStore } from '../../document/documentStore';
import { useEditorStore } from '../../editor/editorStore';
import { reactExportFixture } from '../../inspect/reactExport/reactExportFixture';
import { messages } from '../messages';
import { ExportProjectDialog, useExportProjectDialogStore } from './ExportProjectDialog';

const text = messages.reactExport;

function renderDialog() {
  return render(
    <Provider theme={defaultTheme}>
      <ExportProjectDialog />
    </Provider>,
  );
}

describe('ExportProjectDialog', () => {
  beforeEach(() => {
    const { document } = reactExportFixture();
    useDocumentStore.getState().loadDocument(document);
    useEditorStore.getState().setCurrentPage(document.pages[0]?.id ?? '');
    useExportProjectDialogStore.getState().setOpen(true);
  });

  it('counts the frames on the page and offers to export them', () => {
    renderDialog();
    expect(screen.getByRole('heading', { name: text.heading })).toBeInTheDocument();
    expect(screen.getByText(text.intro)).toBeInTheDocument();
    expect(screen.getByText(`${text.count(3)} ${text.runHint}`)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: text.export })).toBeEnabled();
  });

  it('shows the empty state when no frame is ready for dev', () => {
    renderDialog();
    fireEvent.click(screen.getByRole('radio', { name: text.frameChoices.ready }));
    expect(screen.getByText(messages.emptyStates.reactExport.title)).toBeInTheDocument();
    expect(screen.getByText(messages.emptyStates.reactExport.hint)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: text.export })).toBeDisabled();
  });

  it('closes with Cancel', () => {
    renderDialog();
    act(() => {
      fireEvent.click(screen.getByRole('button', { name: text.cancel }));
    });
    expect(useExportProjectDialogStore.getState().isOpen).toBe(false);
  });
});
