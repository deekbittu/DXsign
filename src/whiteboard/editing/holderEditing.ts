// Opens the text of a sticky note, board shape or table cell for typing, keeping the
// element itself (for a cell: its table) selected, as a double-click, Enter or a newly
// added element does.
import { useEditorStore } from '../../editor/editorStore';
import { startTextEditing } from '../../editor/text/textEditing';
import { currentDocument } from '../../editor/tools/editorContext';
import { holderTextOf, isTextHolder, wholeElementOf } from '../model/textHolders';

export function editHolderText(holderId: string): void {
  const document = currentDocument();
  const holder = document.nodes[holderId];
  if (!isTextHolder(holder)) return;
  const text = holderTextOf(document, holder);
  if (!text) return;
  startTextEditing(text, false);
  useEditorStore.getState().select([wholeElementOf(document, holder)?.id ?? holder.id]);
}
