// Checks do, undo and redo, the 500-step limit, and that documents are never mutated.
import { renameDocumentCommand } from './commands/renameDocument';
import { MAX_UNDO_STEPS, createHistory, executeCommand, redo, undo } from './commandHistory';
import { createDocument } from './createDocument';

describe('command history', () => {
  it('applies, undoes and redoes a command', () => {
    const start = createHistory(createDocument('Poster'));
    const renamed = executeCommand(start, renameDocumentCommand('Poster', 'Flyer'));
    expect(renamed.document.name).toBe('Flyer');
    const undone = undo(renamed);
    expect(undone.document.name).toBe('Poster');
    expect(redo(undone).document.name).toBe('Flyer');
  });

  it('never changes the previous document object', () => {
    const start = createHistory(Object.freeze(createDocument('Poster')));
    executeCommand(start, renameDocumentCommand('Poster', 'Flyer'));
    expect(start.document.name).toBe('Poster');
  });

  it('clears redo after a new command', () => {
    let history = createHistory(createDocument('A'));
    history = executeCommand(history, renameDocumentCommand('A', 'B'));
    history = undo(history);
    history = executeCommand(history, renameDocumentCommand('A', 'C'));
    expect(history.redoStack).toHaveLength(0);
    expect(redo(history)).toBe(history);
  });

  it('keeps only the most recent 500 steps', () => {
    let history = createHistory(createDocument('Name 0'));
    for (let step = 1; step <= MAX_UNDO_STEPS + 10; step += 1) {
      history = executeCommand(
        history,
        renameDocumentCommand(`Name ${String(step - 1)}`, `Name ${String(step)}`),
      );
    }
    expect(history.undoStack).toHaveLength(MAX_UNDO_STEPS);
    while (history.undoStack.length > 0) history = undo(history);
    expect(history.document.name).toBe('Name 10');
  });

  it('does nothing when there is nothing to undo', () => {
    const history = createHistory(createDocument());
    expect(undo(history)).toBe(history);
  });

  it('changes the revision on every do, undo and redo', () => {
    let history = createHistory(createDocument('A'));
    history = executeCommand(history, renameDocumentCommand('A', 'B'));
    history = undo(history);
    history = redo(history);
    expect(history.revision).toBe(3);
  });
});
