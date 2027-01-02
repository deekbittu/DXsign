// Starts, previews and finishes text editing. While typing, the document shows a preview
// with the new text (measured, so auto-sized boxes grow); finishing runs one command:
// adding the layer, changing its text, or deleting it when the text was emptied (the text
// of a sticky note or board shape is kept, empty, since the element itself stays).
import { deleteNodesCommand } from '../../document/commands/deleteNodes';
import { insertNodesCommand } from '../../document/commands/insertNodes';
import { previewNodeChanges, updateNodesCommand } from '../../document/commands/updateNodes';
import type { DxhDocument } from '../../document/documentModel';
import type { TextNode } from '../../document/nodes/nodeTypes';
import { fitTextNode } from '../../document/nodes/textFit';
import { messages } from '../../ui/messages';
import { useEditorStore } from '../editorStore';
import { currentDocument, runCommand, showPreview } from '../tools/editorContext';
import { useTextEditStore, type TextRange } from './textEditState';
import { textHolderOf, wholeElementOf } from '../../whiteboard/model/textHolders';

/** Longest layer name taken from a new layer's text. */
const NAME_LENGTH = 40;

function nameFromText(characters: string): string {
  const firstLine = characters.trim().split('\n')[0] ?? '';
  return firstLine.slice(0, NAME_LENGTH) || messages.layers.defaultNames.text;
}

function editedNode(original: TextNode, characters: string, isNew: boolean): TextNode {
  const named = isNew ? { ...original, name: nameFromText(characters) } : original;
  return fitTextNode({ ...named, characters }, { characters });
}

/** The document with the text typed so far. */
function previewDocument(): DxhDocument | null {
  const { original, isNew, characters } = useTextEditStore.getState();
  if (!original) return null;
  const document = currentDocument();
  if (isNew) return insertNodesCommand('', [editedNode(original, characters, true)]).do(document);
  return previewNodeChanges(document, { [original.id]: { characters } });
}

export function isEditingText(): boolean {
  return useTextEditStore.getState().original !== null;
}

export function startTextEditing(node: TextNode, isNew: boolean, selection?: TextRange): void {
  finishTextEditing();
  const range = selection ?? { start: 0, end: node.characters.length };
  useTextEditStore.getState().start(node, isNew, range);
  const editor = useEditorStore.getState();
  editor.setTool('move');
  editor.select(isNew ? [] : [node.id]);
  showPreview(previewDocument());
}

export function updateEditedText(characters: string, selection: TextRange): void {
  useTextEditStore.getState().update(characters, selection);
  showPreview(previewDocument());
}

function commitText(original: TextNode, characters: string, isNew: boolean): void {
  if (isNew) {
    if (characters.trim() === '') return;
    const node = editedNode(original, characters, true);
    runCommand(insertNodesCommand(messages.commands.addLayer(node.name), [node]));
    useEditorStore.getState().select([node.id]);
    return;
  }
  if (characters === original.characters) return;
  const isStickyText = textHolderOf(currentDocument(), original) !== null;
  if (characters.trim() === '' && !isStickyText) {
    runCommand(deleteNodesCommand([original.id], messages.commands.editText));
    return;
  }
  runCommand(
    updateNodesCommand(messages.commands.editText, {
      [original.id]: { characters },
      ...stickyRename(original, characters),
    }),
  );
}

/**
 * A sticky note is named after its text, so the Layers panel reads like the board, unless
 * someone renamed it by hand.
 */
function stickyRename(original: TextNode, characters: string) {
  const sticky = textHolderOf(currentDocument(), original);
  if (!sticky?.sticky) return {};
  const stickyName = messages.whiteboard.stickyName;
  const oldName =
    original.characters.trim() === '' ? stickyName : nameFromText(original.characters);
  if (sticky.name !== oldName && sticky.name !== stickyName) return {};
  const name = characters.trim() === '' ? stickyName : nameFromText(characters);
  return { [sticky.id]: { name } };
}

/** What to select after editing `id`: the note, shape or table it is in, or the text itself. */
export function selectionAfterEditing(id: string): string {
  const document = currentDocument();
  return wholeElementOf(document, document.nodes[id])?.id ?? id;
}

/** Ends editing and keeps what was typed. Safe to call when nothing is being edited. */
export function finishTextEditing(): void {
  const { original, characters, isNew, clear } = useTextEditStore.getState();
  if (!original) return;
  clear();
  showPreview(null);
  commitText(original, characters, isNew);
}
