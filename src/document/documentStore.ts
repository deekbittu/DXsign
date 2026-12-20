// Holds the open document and its undo history. The document can only change through
// execute, undo and redo (commands), or be replaced as a whole when a file is opened.
import { create } from 'zustand';
import type { Command } from './commands/command';
import { createDocument } from './createDocument';
import { createHistory, executeCommand, redo, undo, type HistoryState } from './commandHistory';
import type { DxhDocument } from './documentModel';

interface DocumentState {
  history: HistoryState;
  /** Revision that was last saved to a file; differs from history.revision when unsaved. */
  savedRevision: number;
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
  execute: (command) => {
    set((state) => ({ history: executeCommand(state.history, command) }));
  },
  undo: () => {
    set((state) => ({ history: undo(state.history) }));
  },
  redo: () => {
    set((state) => ({ history: redo(state.history) }));
  },
  loadDocument: (document, options = { isSaved: true }) => {
    set({ history: createHistory(document), savedRevision: options.isSaved ? 0 : -1 });
  },
  markSaved: (revision) => {
    set({ savedRevision: revision });
  },
}));

export const selectDocument = (state: DocumentState) => state.history.document;
export const selectCanUndo = (state: DocumentState) => state.history.undoStack.length > 0;
export const selectCanRedo = (state: DocumentState) => state.history.redoStack.length > 0;
export const selectHasUnsavedChanges = (state: DocumentState) =>
  state.history.revision !== state.savedRevision;
