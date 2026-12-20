// Holds the open document and its undo history. The document can only change through
// execute, undo and redo (commands), or be replaced as a whole when a file is opened.
// While a layer is being dragged, a preview document shows the change live; it becomes a
// real change (one undo step) only when the drag ends.
import { create } from 'zustand';
import type { Command } from './commands/command';
import { createDocument } from './createDocument';
import { createHistory, executeCommand, redo, undo, type HistoryState } from './commandHistory';
import type { DxhDocument } from './documentModel';

interface DocumentState {
  history: HistoryState;
  /** Revision that was last saved to a file; differs from history.revision when unsaved. */
  savedRevision: number;
  /** Goes up each time another document is loaded, so the editor can reset its view. */
  loadCount: number;
  /** Live result of a drag in progress, drawn instead of the document; never saved. */
  preview: DxhDocument | null;
  setPreview: (preview: DxhDocument | null) => void;
  execute: (command: Command) => void;
  undo: () => void;
  redo: () => void;
  /** Replaces the document (new or opened file) and starts a fresh history. */
  loadDocument: (document: DxhDocument, options?: { isSaved: boolean }) => void;
  markSaved: (revision: number) => void;
}

export const useDocumentStore = create<DocumentState>()((set) => ({
  history: createHistory(createDocument()),
  savedRevision: 0,
  loadCount: 0,
  preview: null,
  setPreview: (preview) => {
    set({ preview });
  },
  execute: (command) => {
    set((state) => ({ history: executeCommand(state.history, command), preview: null }));
  },
  undo: () => {
    set((state) => ({ history: undo(state.history), preview: null }));
  },
  redo: () => {
    set((state) => ({ history: redo(state.history), preview: null }));
  },
  loadDocument: (document, options = { isSaved: true }) => {
    set((state) => ({
      history: createHistory(document),
      savedRevision: options.isSaved ? 0 : -1,
      preview: null,
      loadCount: state.loadCount + 1,
    }));
  },
  markSaved: (revision) => {
    set({ savedRevision: revision });
  },
}));

export const selectDocument = (state: DocumentState) => state.history.document;
/** What the canvas shows: the drag preview if there is one, otherwise the document. */
export const selectVisibleDocument = (state: DocumentState) =>
  state.preview ?? state.history.document;
export const selectCanUndo = (state: DocumentState) => state.history.undoStack.length > 0;
export const selectCanRedo = (state: DocumentState) => state.history.redoStack.length > 0;
export const selectHasUnsavedChanges = (state: DocumentState) =>
  state.history.revision !== state.savedRevision;
