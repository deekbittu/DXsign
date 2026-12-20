// Checks renaming the document from the top bar, including the empty-name message.
import { fireEvent, render, screen } from '@testing-library/react';
import { createDocument } from '../../document/createDocument';
import {
  selectDocument,
  selectHasUnsavedChanges,
  useDocumentStore,
} from '../../document/documentStore';
import { messages } from '../messages';
import { DxsignProvider } from '../theme/DxsignProvider';
import { DocumentNameField } from './DocumentNameField';

function renderField() {
  render(
    <DxsignProvider>
      <DocumentNameField />
    </DxsignProvider>,
  );
  return screen.getByRole('textbox', { name: messages.shell.documentNameLabel });
}

describe('DocumentNameField', () => {
  beforeEach(() => {
    useDocumentStore.getState().loadDocument(createDocument('Poster'));
  });

  it('renames the document with an undoable command when the field loses focus', () => {
    const field = renderField();
    fireEvent.change(field, { target: { value: 'Flyer' } });
    fireEvent.blur(field);
    const state = useDocumentStore.getState();
    expect(selectDocument(state).name).toBe('Flyer');
    expect(selectHasUnsavedChanges(state)).toBe(true);
    state.undo();
    expect(selectDocument(useDocumentStore.getState()).name).toBe('Poster');
  });

  it('explains an empty name under the field and clears the message once fixed', () => {
    const field = renderField();
    fireEvent.change(field, { target: { value: '   ' } });
    fireEvent.blur(field);
    expect(screen.getByText(messages.shell.documentNameRequired)).toBeInTheDocument();
    expect(field).toHaveAttribute('aria-invalid', 'true');
    expect(selectDocument(useDocumentStore.getState()).name).toBe('Poster');

    fireEvent.change(field, { target: { value: 'Flyer' } });
    expect(screen.queryByText(messages.shell.documentNameRequired)).not.toBeInTheDocument();
  });
});
