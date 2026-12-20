// Undo and redo history. Keeps at most 500 steps; the oldest step is dropped first.
// The revision number changes with every do, undo and redo, so the app can tell
// whether the document differs from the last saved version.
import type { Command } from './commands/command';
import type { DxhDocument } from './documentModel';

export const MAX_UNDO_STEPS = 500;

export interface HistoryState {
  readonly document: DxhDocument;
  readonly undoStack: readonly Command[];
  readonly redoStack: readonly Command[];
  readonly revision: number;
}

export function createHistory(document: DxhDocument): HistoryState {
  return { document, undoStack: [], redoStack: [], revision: 0 };
}

export function executeCommand(history: HistoryState, command: Command): HistoryState {
  const undoStack = [...history.undoStack, command].slice(-MAX_UNDO_STEPS);
  return {
    document: command.do(history.document),
    undoStack,
    redoStack: [],
    revision: history.revision + 1,
  };
}

export function undo(history: HistoryState): HistoryState {
  const command = history.undoStack.at(-1);
  if (!command) return history;
  return {
    document: command.undo(history.document),
    undoStack: history.undoStack.slice(0, -1),
    redoStack: [...history.redoStack, command],
    revision: history.revision + 1,
  };
}

export function redo(history: HistoryState): HistoryState {
  const command = history.redoStack.at(-1);
  if (!command) return history;
  return {
    document: command.do(history.document),
    undoStack: [...history.undoStack, command],
    redoStack: history.redoStack.slice(0, -1),
    revision: history.revision + 1,
  };
}
