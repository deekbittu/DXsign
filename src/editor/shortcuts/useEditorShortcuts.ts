// Listens for editor shortcuts while the editor is open. Keys typed into text fields,
// menus and dialogs are left alone. Holding the space bar pans like the hand tool. Enter,
// Escape or another tool finishes a path the pen is drawing; they also end point editing.
// In Inspect mode only shortcuts that leave the document alone work, and Alt measures to
// the parent layer. Boards and designs each have a few shortcuts of their own.
import { usePlayerStore } from '../../prototype/player/playerStore';
import { useEffect } from 'react';
import { useEditorStore } from '../editorStore';
import { finishPen } from '../tools/penTool';
import { finishTextEditing } from '../text/textEditing';
import { deleteSelectedPoint } from '../tools/pointEditTool';
import { usePenStore } from '../vector/penState';
import { usePointEditStore } from '../vector/pointEditState';
import { findShortcut } from './editorShortcuts';
import { isInspectMode } from '../../prototype/editing/prototypeMode';
import { useInspectStore } from '../../inspect/editing/inspectState';
import { worksInInspect } from '../../inspect/editing/inspectShortcuts';
import { isBoardOpen, worksInDocument } from '../../whiteboard/editing/boardMode';

function isTypingTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  if (target.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName))
    return true;
  return (
    target.closest('[role="dialog"], [role="alertdialog"], [role="menu"], [role="listbox"]') !==
    null
  );
}

/** Enter or Escape finishes a path the pen tool is drawing. */
function handlePenKey(event: KeyboardEvent): boolean {
  const isFinishKey = event.key === 'Enter' || event.key === 'Escape';
  if (!isFinishKey || usePenStore.getState().points.length === 0) return false;
  event.preventDefault();
  finishPen();
  return true;
}

/** Keys while a vector is open for point editing: Delete removes a point, Enter or Escape ends. */
function handlePointEditKey(event: KeyboardEvent): boolean {
  if (!usePointEditStore.getState().layerId) return false;
  if (event.key === 'Enter' || event.key === 'Escape') {
    usePointEditStore.getState().stop();
  } else if (event.key === 'Delete' || event.key === 'Backspace') {
    deleteSelectedPoint();
  } else {
    return false;
  }
  event.preventDefault();
  return true;
}

function onKeyDown(event: KeyboardEvent): void {
  // While the prototype plays, its own keys take over and editing shortcuts stay off.
  if (usePlayerStore.getState().session) return;
  if (isTypingTarget(event.target) || handlePenKey(event) || handlePointEditKey(event)) return;
  if (event.key === 'Alt') useInspectStore.getState().setMeasureToParent(true);
  if (event.code === 'Space') {
    event.preventDefault();
    if (!event.repeat) useEditorStore.getState().setSpacePanning(true);
    return;
  }
  const isBoard = isBoardOpen();
  const shortcut = findShortcut(event, ({ id }) => worksInDocument(id, isBoard));
  if (!shortcut || (isInspectMode() && !worksInInspect(shortcut.id))) return;
  event.preventDefault();
  shortcut.run();
}

function onKeyUp(event: KeyboardEvent): void {
  if (event.code === 'Space') useEditorStore.getState().setSpacePanning(false);
  if (event.key === 'Alt') useInspectStore.getState().setMeasureToParent(false);
}

function onBlur(): void {
  useEditorStore.getState().setSpacePanning(false);
  useInspectStore.getState().setMeasureToParent(false);
}

export function useEditorShortcuts(): void {
  useEffect(() => {
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', onBlur);
    const stopWatchingTool = useEditorStore.subscribe((state, previous) => {
      if (previous.tool === 'pen' && state.tool !== 'pen') finishPen();
      if (state.tool !== previous.tool && state.tool !== 'move') finishTextEditing();
      const { layerId, stop } = usePointEditStore.getState();
      const stillEditing = state.tool === 'move' && state.selectedIds.length === 1;
      if (layerId && (!stillEditing || state.selectedIds[0] !== layerId)) stop();
    });
    return () => {
      stopWatchingTool();
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', onBlur);
    };
  }, []);
}
