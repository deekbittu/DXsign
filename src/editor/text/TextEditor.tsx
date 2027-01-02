// The hidden text field that receives typing while a text layer is edited. Keeping the
// browser's own field means keyboard layouts, input methods, copy and paste, and screen
// readers all work; the canvas draws the text, the caret and the selection.
import {
  useEffect,
  useRef,
  type ChangeEvent,
  type FocusEvent,
  type KeyboardEvent,
  type SyntheticEvent,
} from 'react';
import { selectVisibleDocument, useDocumentStore } from '../../document/documentStore';
import { applyToPoint } from '../../document/geometry/matrix';
import { pageMatrix } from '../../document/geometry/nodeTransform';
import { messages } from '../../ui/messages';
import { pageToScreen } from '../camera/camera';
import { useEditorStore } from '../editorStore';
import { finishTextEditing, selectionAfterEditing, updateEditedText } from './textEditing';
import { useTextEditStore } from './textEditState';

/** At least 16 px so phone browsers don't zoom the page when the field gets focus. */
const FIELD_FONT_SIZE_PX = 16;

function useFieldPosition(layerId: string | null) {
  const document = useDocumentStore(selectVisibleDocument);
  const camera = useEditorStore((state) => state.camera);
  const node = layerId ? document.nodes[layerId] : undefined;
  if (!node) return { x: 0, y: 0 };
  return pageToScreen(camera, applyToPoint(pageMatrix(document, node), { x: 0, y: 0 }));
}

function rangeOf(field: HTMLTextAreaElement) {
  return { start: field.selectionStart, end: field.selectionEnd };
}

const FIELD_STYLE = {
  position: 'absolute',
  width: 1,
  height: 1,
  padding: 0,
  border: 0,
  opacity: 0,
  resize: 'none',
  overflow: 'hidden',
  fontSize: FIELD_FONT_SIZE_PX,
} as const;

function onChange(event: ChangeEvent<HTMLTextAreaElement>) {
  updateEditedText(event.target.value, rangeOf(event.target));
}

function onSelect(event: SyntheticEvent<HTMLTextAreaElement>) {
  useTextEditStore.getState().select(rangeOf(event.currentTarget));
}

/** Escape ends editing and leaves the layer selected. */
function onKeyDown(event: KeyboardEvent<HTMLTextAreaElement>) {
  if (event.key !== 'Escape') return;
  event.preventDefault();
  const id = useTextEditStore.getState().original?.id;
  finishTextEditing();
  if (id && useDocumentStore.getState().history.document.nodes[id])
    useEditorStore.getState().select([selectionAfterEditing(id)]);
}

/**
 * Focus moving to another control ends editing. Pressing on the canvas is left to the move
 * tool, which may keep editing; focus lost to nothing (a panel re-rendering, another
 * window) comes back to the field.
 */
function onBlur(event: FocusEvent<HTMLTextAreaElement>) {
  const field = event.currentTarget;
  if (event.relatedTarget === null) {
    requestAnimationFrame(() => {
      if (useTextEditStore.getState().original && document.activeElement === document.body)
        field.focus({ preventScroll: true });
    });
    return;
  }
  if (!(event.relatedTarget instanceof HTMLCanvasElement)) finishTextEditing();
}

export function TextEditor() {
  const fieldRef = useRef<HTMLTextAreaElement>(null);
  const original = useTextEditStore((state) => state.original);
  const characters = useTextEditStore((state) => state.characters);
  const selection = useTextEditStore((state) => state.selection);
  const position = useFieldPosition(original?.id ?? null);

  useEffect(() => {
    const field = fieldRef.current;
    if (!field || !original) return;
    if (document.activeElement !== field) field.focus({ preventScroll: true });
    if (field.selectionStart !== selection.start || field.selectionEnd !== selection.end)
      field.setSelectionRange(selection.start, selection.end);
  }, [original, selection]);

  if (!original) return null;
  return (
    <textarea
      ref={fieldRef}
      aria-label={messages.text.fieldLabel}
      value={characters}
      onChange={onChange}
      onSelect={onSelect}
      onKeyDown={onKeyDown}
      onBlur={onBlur}
      spellCheck={false}
      autoCapitalize="off"
      style={{ ...FIELD_STYLE, left: position.x, top: position.y }}
    />
  );
}
