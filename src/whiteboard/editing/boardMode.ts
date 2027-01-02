// What changes when the open document is a board: the tools on offer, and the shortcuts
// that work. Boards have no Prototype or Inspect mode and no design-only tools; the
// sticky note tool works only on boards.
import { selectVisibleDocument, useDocumentStore } from '../../document/documentStore';
import type { ToolId } from '../../editor/editorStore';
import type { ShortcutId } from '../../editor/shortcuts/shortcutNames';

export const BOARD_TOOLS: readonly ToolId[] = [
  'move',
  'sticky',
  'boardShape',
  'connector',
  'section',
  'stamp',
  'marker',
  'highlighter',
  'table',
  'text',
  'hand',
];

const DESIGN_ONLY_SHORTCUTS: ReadonlySet<ShortcutId> = new Set<ShortcutId>([
  'frame',
  'rectangle',
  'ellipse',
  'line',
  'arrow',
  'pen',
  'pencil',
  'prototypeMode',
  'inspectMode',
  'autoLayout',
  'createComponent',
]);

const BOARD_ONLY_SHORTCUTS: ReadonlySet<ShortcutId> = new Set<ShortcutId>([
  'sticky',
  'boardShape',
  'connector',
  'section',
  'stamp',
  'marker',
  'highlighter',
]);

export function isBoardOpen(): boolean {
  return useDocumentStore.getState().history.document.type === 'board';
}

export function useIsBoard(): boolean {
  return useDocumentStore((state) => selectVisibleDocument(state).type === 'board');
}

/** Whether a shortcut works in the open document. */
export function worksInDocument(id: ShortcutId, isBoard: boolean): boolean {
  return isBoard ? !DESIGN_ONLY_SHORTCUTS.has(id) : !BOARD_ONLY_SHORTCUTS.has(id);
}
