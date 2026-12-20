// Checks the document store: commands, undo state and unsaved-change tracking.
import { renameDocumentCommand } from './commands/renameDocument';
import { createDocument } from './createDocument';
import {
  selectCanRedo,
  selectCanUndo,
  selectDocument,
  selectHasUnsavedChanges,
  useDocumentStore,
} from './documentStore';

describe('documentStore', () => {
  beforeEach(() => {
    useDocumentStore.getState().loadDocument(createDocument('Poster'));
  });

  it('starts with no unsaved changes and nothing to undo', () => {
    const state = useDocumentStore.getState();
    expect(selectHasUnsavedChanges(state)).toBe(false);
    expect(selectCanUndo(state)).toBe(false);
  });

  it('tracks unsaved changes until marked saved', () => {
    const store = useDocumentStore.getState();
    store.execute(renameDocumentCommand('Poster', 'Flyer'));
    let state = useDocumentStore.getState();
    expect(selectDocument(state).name).toBe('Flyer');
    expect(selectHasUnsavedChanges(state)).toBe(true);
    state.markSaved(state.history.revision);
    state = useDocumentStore.getState();
    expect(selectHasUnsavedChanges(state)).toBe(false);
  });

  it('undoes and redoes through the store', () => {
    const store = useDocumentStore.getState();
    store.execute(renameDocumentCommand('Poster', 'Flyer'));
    store.undo();
    expect(selectDocument(useDocumentStore.getState()).name).toBe('Poster');
    expect(selectCanRedo(useDocumentStore.getState())).toBe(true);
    store.redo();
    expect(selectDocument(useDocumentStore.getState()).name).toBe('Flyer');
  });

  it('marks a restored document as unsaved', () => {
    useDocumentStore.getState().loadDocument(createDocument('Recovered'), { isSaved: false });
    expect(selectHasUnsavedChanges(useDocumentStore.getState())).toBe(true);
  });
});
