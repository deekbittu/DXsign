// Tests the Export HTML prototype dialog: the screen count, where each list's sample data
// comes from, the note when no list is marked, and closing it.
import { act, fireEvent, render, screen } from '@testing-library/react';
import { Provider, defaultTheme } from '@adobe/react-spectrum';
import { beforeEach, describe, expect, it } from 'vitest';
import { useDocumentStore } from '../../document/documentStore';
import { useEditorStore } from '../../editor/editorStore';
import { reactExportFixture } from '../../inspect/reactExport/reactExportFixture';
import { SAMPLE_COUNT, sampleDataCommand } from '../../inspect/sampleData/sampleDataSets';
import { sampleDesign } from '../../testing/sampleDesign';
import { messages } from '../messages';
import { PrototypeDialog, usePrototypeDialogStore } from './PrototypeDialog';

const text = messages.htmlPrototype;

function renderDialog() {
  return render(
    <Provider theme={defaultTheme}>
      <PrototypeDialog />
    </Provider>,
  );
}

function load(document: ReturnType<typeof reactExportFixture>['document']) {
  useDocumentStore.getState().loadDocument(document);
  useEditorStore.getState().setCurrentPage(document.pages[0]?.id ?? '');
  usePrototypeDialogStore.getState().setOpen(true);
}

describe('PrototypeDialog', () => {
  beforeEach(() => {
    load(reactExportFixture().document);
  });

  it('counts the screens and lists made-up sample data', () => {
    renderDialog();
    expect(screen.getByRole('heading', { name: text.heading })).toBeInTheDocument();
    expect(screen.getByText(text.intro)).toBeInTheDocument();
    expect(screen.getByText(text.count(3))).toBeInTheDocument();
    expect(screen.getByText(text.sampleNote)).toBeInTheDocument();
    expect(screen.getByText(text.listSource('Orders', SAMPLE_COUNT, false))).toBeInTheDocument();
    expect(screen.getByRole('button', { name: text.importData })).toBeEnabled();
    expect(screen.getByRole('button', { name: text.saveSample })).toBeEnabled();
    expect(screen.getByRole('button', { name: text.useMadeUp })).toBeDisabled();
  });

  it('shows imported records and goes back to made-up ones', () => {
    const { document } = reactExportFixture();
    load(sampleDataCommand('Import', { Orders: [{ customer: 'Ada' }] }).do(document));
    renderDialog();
    expect(screen.getByText(text.listSource('Orders', 1, true))).toBeInTheDocument();
    act(() => {
      fireEvent.click(screen.getByRole('button', { name: text.useMadeUp }));
    });
    expect(screen.getByText(text.listSource('Orders', SAMPLE_COUNT, false))).toBeInTheDocument();
  });

  it('explains how to mark a list when there is none', () => {
    load(sampleDesign().document);
    renderDialog();
    expect(screen.getByText(text.noLists)).toBeInTheDocument();
  });

  it('closes with Cancel', () => {
    renderDialog();
    act(() => {
      fireEvent.click(screen.getByRole('button', { name: text.cancel }));
    });
    expect(usePrototypeDialogStore.getState().isOpen).toBe(false);
  });
});
