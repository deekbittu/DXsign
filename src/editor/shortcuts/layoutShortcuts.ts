// Keyboard shortcuts for align, distribute, Auto Layout, Create component, the Design /
// Prototype switch (Shift+E), Copy as SVG
// (Ctrl/Cmd+Alt+C, since Chrome keeps Ctrl+Shift+C for its developer tools) and Import (Ctrl/Cmd+Shift+K). Align uses Alt with a letter
// (A left, D right, W top, S bottom, H and V centers), as many design tools do.
import { addAutoLayout, alignSelection, distributeSelection } from '../actions/layoutActions';
import { copySelectionAsSvg } from '../actions/exportActions';
import { importFromPicker } from '../actions/importActions';
import { createComponentFromSelection } from '../actions/libraryActions';
import type { AlignEdge, DistributeAxis } from '../../document/layout/align';
import type { KeyCombo, Shortcut } from './editorShortcuts';
import type { ShortcutId } from './shortcutNames';
import { toggleEditorMode, toggleInspectMode } from '../../prototype/editing/prototypeMode';

const alt = (code: string, shift = false): KeyCombo => ({ code, alt: true, shift });
const later = (action: () => Promise<void>) => () => {
  void action();
};

const ALIGN_KEYS: readonly [ShortcutId, string, AlignEdge][] = [
  ['alignLeft', 'KeyA', 'left'],
  ['alignCenterX', 'KeyH', 'center-x'],
  ['alignRight', 'KeyD', 'right'],
  ['alignTop', 'KeyW', 'top'],
  ['alignCenterY', 'KeyV', 'center-y'],
  ['alignBottom', 'KeyS', 'bottom'],
];

const DISTRIBUTE_KEYS: readonly [ShortcutId, string, DistributeAxis][] = [
  ['distributeHorizontal', 'KeyH', 'horizontal'],
  ['distributeVertical', 'KeyV', 'vertical'],
];

export const LAYOUT_SHORTCUTS: readonly Shortcut[] = [
  ...ALIGN_KEYS.map(([id, code, edge]): Shortcut => ({
    id,
    group: 'layout',
    combos: [alt(code)],
    run: () => {
      alignSelection(edge);
    },
  })),
  ...DISTRIBUTE_KEYS.map(([id, code, axis]): Shortcut => ({
    id,
    group: 'layout',
    combos: [alt(code, true)],
    run: () => {
      distributeSelection(axis);
    },
  })),
  {
    id: 'autoLayout',
    group: 'layout',
    combos: [{ code: 'KeyA', shift: true }],
    run: addAutoLayout,
  },
  {
    id: 'createComponent',
    group: 'arrange',
    combos: [{ code: 'KeyK', command: true, alt: true }],
    run: createComponentFromSelection,
  },
  {
    id: 'prototypeMode',
    group: 'view',
    combos: [{ code: 'KeyE', shift: true }],
    run: toggleEditorMode,
  },
  {
    id: 'inspectMode',
    group: 'view',
    combos: [{ code: 'KeyI', shift: true }],
    run: toggleInspectMode,
  },
  {
    id: 'copyAsSvg',
    group: 'edit',
    combos: [{ code: 'KeyC', command: true, alt: true }],
    run: later(copySelectionAsSvg),
  },
  {
    id: 'importFile',
    group: 'edit',
    combos: [{ code: 'KeyK', command: true, shift: true }],
    run: later(importFromPicker),
  },
];
