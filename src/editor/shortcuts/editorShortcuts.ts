// Keyboard shortcuts of the editor, as data: the shortcuts dialog (milestone 1C) lists
// this same table. Keys are matched by their position (KeyboardEvent.code), so they work
// with any keyboard layout.
import { useDocumentStore } from '../../document/documentStore';
import {
  deleteSelection,
  nudgeSelection,
  NUDGE_LARGE,
  NUDGE_SMALL,
  selectAll,
} from '../actions/selectionActions';
import { zoomIn, zoomOut, zoomTo100, zoomToFit, zoomToSelection } from '../actions/viewActions';
import { useEditorStore, type ToolId } from '../editorStore';

export interface KeyCombo {
  readonly code: string;
  /** Ctrl on Windows and Linux, Cmd on macOS. */
  readonly command?: boolean;
  readonly shift?: boolean;
}

export interface Shortcut {
  readonly combos: readonly KeyCombo[];
  readonly run: () => void;
}

const editor = () => useEditorStore.getState();
const tool = (id: ToolId) => () => {
  editor().setTool(id);
};
const nudge = (x: number, y: number) => () => {
  nudgeSelection(x, y);
};

export const EDITOR_SHORTCUTS: readonly Shortcut[] = [
  { combos: [{ code: 'KeyV' }], run: tool('move') },
  { combos: [{ code: 'KeyH' }], run: tool('hand') },
  { combos: [{ code: 'KeyF' }], run: tool('frame') },
  { combos: [{ code: 'KeyR' }], run: tool('rectangle') },
  { combos: [{ code: 'KeyO' }], run: tool('ellipse') },
  { combos: [{ code: 'KeyL' }], run: tool('line') },
  { combos: [{ code: 'KeyL', shift: true }], run: tool('arrow') },
  {
    combos: [{ code: 'KeyR', shift: true }],
    run: () => {
      editor().toggleView('showRulers');
    },
  },
  {
    combos: [{ code: 'KeyG', shift: true }],
    run: () => {
      editor().toggleView('showLayoutGrids');
    },
  },
  {
    combos: [{ code: 'Quote', command: true }],
    run: () => {
      editor().toggleView('showPixelGrid');
    },
  },
  { combos: [{ code: 'Digit0', shift: true }], run: zoomTo100 },
  { combos: [{ code: 'Digit1', shift: true }], run: zoomToFit },
  { combos: [{ code: 'Digit2', shift: true }], run: zoomToSelection },
  {
    combos: [{ code: 'Equal' }, { code: 'NumpadAdd' }, { code: 'Equal', command: true }],
    run: zoomIn,
  },
  {
    combos: [{ code: 'Minus' }, { code: 'NumpadSubtract' }, { code: 'Minus', command: true }],
    run: zoomOut,
  },
  { combos: [{ code: 'Delete' }, { code: 'Backspace' }], run: deleteSelection },
  {
    combos: [{ code: 'Escape' }],
    run: () => {
      editor().select([]);
    },
  },
  { combos: [{ code: 'KeyA', command: true }], run: selectAll },
  {
    combos: [{ code: 'KeyZ', command: true }],
    run: () => {
      useDocumentStore.getState().undo();
    },
  },
  {
    combos: [
      { code: 'KeyZ', command: true, shift: true },
      { code: 'KeyY', command: true },
    ],
    run: () => {
      useDocumentStore.getState().redo();
    },
  },
  { combos: [{ code: 'ArrowLeft' }], run: nudge(-NUDGE_SMALL, 0) },
  { combos: [{ code: 'ArrowRight' }], run: nudge(NUDGE_SMALL, 0) },
  { combos: [{ code: 'ArrowUp' }], run: nudge(0, -NUDGE_SMALL) },
  { combos: [{ code: 'ArrowDown' }], run: nudge(0, NUDGE_SMALL) },
  { combos: [{ code: 'ArrowLeft', shift: true }], run: nudge(-NUDGE_LARGE, 0) },
  { combos: [{ code: 'ArrowRight', shift: true }], run: nudge(NUDGE_LARGE, 0) },
  { combos: [{ code: 'ArrowUp', shift: true }], run: nudge(0, -NUDGE_LARGE) },
  { combos: [{ code: 'ArrowDown', shift: true }], run: nudge(0, NUDGE_LARGE) },
];

export function matchesCombo(event: KeyboardEvent, combo: KeyCombo): boolean {
  return (
    event.code === combo.code &&
    (event.ctrlKey || event.metaKey) === (combo.command ?? false) &&
    event.shiftKey === (combo.shift ?? false) &&
    !event.altKey
  );
}

export function findShortcut(event: KeyboardEvent): Shortcut | undefined {
  return EDITOR_SHORTCUTS.find((shortcut) =>
    shortcut.combos.some((combo) => matchesCombo(event, combo)),
  );
}
