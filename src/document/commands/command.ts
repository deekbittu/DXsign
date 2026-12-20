// A Command is the only way to change a document. It returns a new document instead of
// changing the old one, so undo is exact and the renderer can compare versions cheaply.
import type { DxhDocument } from '../documentModel';

export interface Command {
  /** Short description for the undo history, such as "Rename document". */
  readonly label: string;
  do(document: DxhDocument): DxhDocument;
  undo(document: DxhDocument): DxhDocument;
}
