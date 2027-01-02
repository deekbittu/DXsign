// Keyboard shortcuts of the editor, as data: the shortcuts dialog lists this same table,
// grouped and named from messages.shortcuts. Keys are matched by their position
// (KeyboardEvent.code), so they work with any keyboard layout.
import { useDocumentStore } from '../../document/documentStore';
import {
  copySelection,
  cutSelection,
  duplicateSelection,
  pasteClipboard,
} from '../actions/clipboardActions';
import {
  arrangeSelection,
  groupSelection,
  lockSelection,
  toggleSelectionVisible,
  ungroupSelection,
} from '../actions/layerActions';
import {
  deleteSelection,
  nudgeSelection,
  NUDGE_LARGE,
  NUDGE_SMALL,
  selectAll,
} from '../actions/selectionActions';
import { flattenSelection } from '../actions/vectorActions';
import { startPointEditing } from '../tools/pointEditTool';
import { zoomIn, zoomOut, zoomTo100, zoomToFit, zoomToSelection } from '../actions/viewActions';
import { useEditorStore, type ToolId } from '../editorStore';
import { LAYOUT_SHORTCUTS } from './layoutShortcuts';
import { useShortcutDialogStore } from './shortcutDialogStore';
import type { ShortcutGroup, ShortcutId } from './shortcutNames';

export interface KeyCombo {
  readonly code: string;
  /** Ctrl on Windows and Linux, Cmd on macOS. */
  readonly command?: boolean;
  readonly shift?: boolean;
  /** Alt on Windows and Linux, Option on macOS. */
  readonly alt?: boolean;
}

export interface Shortcut {
  readonly id: ShortcutId;
  readonly group: ShortcutGroup;
  readonly combos: readonly KeyCombo[];
  readonly run: () => void;
}

const editor = () => useEditorStore.getState();
const tool = (id: ToolId) => () => {
  editor().setTool(id);
};
const toggle = (option: Parameters<ReturnType<typeof editor>['toggleView']>[0]) => () => {
  editor().toggleView(option);
};
const nudge = (x: number, y: number) => () => {
  nudgeSelection(x, y);
};
const later = (action: () => Promise<void>) => () => {
  void action();
};
const key = (code: string, command = false, shift = false): KeyCombo => ({ code, command, shift });

const TOOLS: readonly Shortcut[] = [
  { id: 'move', group: 'tools', combos: [key('KeyV')], run: tool('move') },
  { id: 'hand', group: 'tools', combos: [key('KeyH')], run: tool('hand') },
  { id: 'frame', group: 'tools', combos: [key('KeyF')], run: tool('frame') },
  { id: 'rectangle', group: 'tools', combos: [key('KeyR')], run: tool('rectangle') },
  { id: 'ellipse', group: 'tools', combos: [key('KeyO')], run: tool('ellipse') },
  { id: 'line', group: 'tools', combos: [key('KeyL')], run: tool('line') },
  { id: 'arrow', group: 'tools', combos: [key('KeyL', false, true)], run: tool('arrow') },
  { id: 'pen', group: 'tools', combos: [key('KeyP')], run: tool('pen') },
  { id: 'pencil', group: 'tools', combos: [key('KeyP', false, true)], run: tool('pencil') },
  { id: 'text', group: 'tools', combos: [key('KeyT')], run: tool('text') },
  { id: 'sticky', group: 'tools', combos: [key('KeyS')], run: tool('sticky') },
  { id: 'boardShape', group: 'tools', combos: [key('KeyR')], run: tool('boardShape') },
  { id: 'connector', group: 'tools', combos: [key('KeyC')], run: tool('connector') },
  { id: 'section', group: 'tools', combos: [{ code: 'KeyS', shift: true }], run: tool('section') },
  { id: 'stamp', group: 'tools', combos: [key('KeyE')], run: tool('stamp') },
  { id: 'marker', group: 'tools', combos: [key('KeyM')], run: tool('marker') },
  {
    id: 'highlighter',
    group: 'tools',
    combos: [{ code: 'KeyM', shift: true }],
    run: tool('highlighter'),
  },
];

const EDIT: readonly Shortcut[] = [
  {
    id: 'undo',
    group: 'edit',
    combos: [key('KeyZ', true)],
    run: () => {
      useDocumentStore.getState().undo();
    },
  },
  {
    id: 'redo',
    group: 'edit',
    combos: [key('KeyZ', true, true), key('KeyY', true)],
    run: () => {
      useDocumentStore.getState().redo();
    },
  },
  { id: 'copy', group: 'edit', combos: [key('KeyC', true)], run: later(copySelection) },
  { id: 'cut', group: 'edit', combos: [key('KeyX', true)], run: later(cutSelection) },
  { id: 'paste', group: 'edit', combos: [key('KeyV', true)], run: later(pasteClipboard) },
  { id: 'duplicate', group: 'edit', combos: [key('KeyD', true)], run: duplicateSelection },
  {
    id: 'delete',
    group: 'edit',
    combos: [key('Delete'), key('Backspace')],
    run: deleteSelection,
  },
  { id: 'selectAll', group: 'edit', combos: [key('KeyA', true)], run: selectAll },
  {
    id: 'deselect',
    group: 'edit',
    combos: [key('Escape')],
    run: () => {
      editor().select([]);
    },
  },
];

const ARRANGE: readonly Shortcut[] = [
  { id: 'group', group: 'arrange', combos: [key('KeyG', true)], run: groupSelection },
  { id: 'ungroup', group: 'arrange', combos: [key('KeyG', true, true)], run: ungroupSelection },
  {
    id: 'bringForward',
    group: 'arrange',
    combos: [key('BracketRight', true)],
    run: () => {
      arrangeSelection('forward');
    },
  },
  {
    id: 'sendBackward',
    group: 'arrange',
    combos: [key('BracketLeft', true)],
    run: () => {
      arrangeSelection('backward');
    },
  },
  {
    id: 'bringToFront',
    group: 'arrange',
    combos: [key('BracketRight', true, true)],
    run: () => {
      arrangeSelection('front');
    },
  },
  {
    id: 'sendToBack',
    group: 'arrange',
    combos: [key('BracketLeft', true, true)],
    run: () => {
      arrangeSelection('back');
    },
  },
  {
    id: 'hideShow',
    group: 'arrange',
    combos: [key('KeyH', true, true)],
    run: toggleSelectionVisible,
  },
  { id: 'lock', group: 'arrange', combos: [key('KeyL', true, true)], run: lockSelection },
  { id: 'flatten', group: 'arrange', combos: [key('KeyE', true)], run: later(flattenSelection) },
  {
    id: 'editPoints',
    group: 'arrange',
    combos: [key('Enter')],
    run: () => {
      startPointEditing();
    },
  },
  { id: 'nudge', group: 'arrange', combos: [key('ArrowLeft')], run: nudge(-NUDGE_SMALL, 0) },
  {
    id: 'nudgeLarge',
    group: 'arrange',
    combos: [key('ArrowLeft', false, true)],
    run: nudge(-NUDGE_LARGE, 0),
  },
];

/** The other arrow keys work like the left one; the dialog lists only the left one. */
const MORE_NUDGES: readonly Shortcut[] = (
  [
    ['ArrowRight', 1, 0],
    ['ArrowUp', 0, -1],
    ['ArrowDown', 0, 1],
  ] as const
).flatMap(([code, x, y]) => [
  {
    id: 'nudge',
    group: 'hidden',
    combos: [key(code)],
    run: nudge(x * NUDGE_SMALL, y * NUDGE_SMALL),
  },
  {
    id: 'nudgeLarge',
    group: 'hidden',
    combos: [key(code, false, true)],
    run: nudge(x * NUDGE_LARGE, y * NUDGE_LARGE),
  },
]);

const VIEW: readonly Shortcut[] = [
  {
    id: 'zoomIn',
    group: 'view',
    combos: [key('Equal'), key('NumpadAdd'), key('Equal', true)],
    run: zoomIn,
  },
  {
    id: 'zoomOut',
    group: 'view',
    combos: [key('Minus'), key('NumpadSubtract'), key('Minus', true)],
    run: zoomOut,
  },
  { id: 'zoom100', group: 'view', combos: [key('Digit0', false, true)], run: zoomTo100 },
  { id: 'zoomFit', group: 'view', combos: [key('Digit1', false, true)], run: zoomToFit },
  {
    id: 'zoomSelection',
    group: 'view',
    combos: [key('Digit2', false, true)],
    run: zoomToSelection,
  },
  { id: 'rulers', group: 'view', combos: [key('KeyR', false, true)], run: toggle('showRulers') },
  {
    id: 'layoutGrids',
    group: 'view',
    combos: [key('KeyG', false, true)],
    run: toggle('showLayoutGrids'),
  },
  { id: 'pixelGrid', group: 'view', combos: [key('Quote', true)], run: toggle('showPixelGrid') },
  {
    id: 'shortcuts',
    group: 'view',
    combos: [key('Slash', true)],
    run: () => {
      useShortcutDialogStore.getState().setOpen(true);
    },
  },
];

export const EDITOR_SHORTCUTS: readonly Shortcut[] = [
  ...TOOLS,
  ...EDIT,
  ...ARRANGE,
  ...MORE_NUDGES,
  ...LAYOUT_SHORTCUTS,
  ...VIEW,
];

export function matchesCombo(event: KeyboardEvent, combo: KeyCombo): boolean {
  return (
    event.code === combo.code &&
    (event.ctrlKey || event.metaKey) === (combo.command ?? false) &&
    event.shiftKey === (combo.shift ?? false) &&
    event.altKey === (combo.alt ?? false)
  );
}

/** The shortcut for this key press, among those `accepts` allows (all by default). */
export function findShortcut(
  event: KeyboardEvent,
  accepts: (shortcut: Shortcut) => boolean = () => true,
): Shortcut | undefined {
  return EDITOR_SHORTCUTS.find(
    (shortcut) => accepts(shortcut) && shortcut.combos.some((combo) => matchesCombo(event, combo)),
  );
}
