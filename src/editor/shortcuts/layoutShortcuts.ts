// Keyboard shortcuts for align, distribute and Auto Layout. Align uses Alt with a letter
// (A left, D right, W top, S bottom, H and V centers), as many design tools do.
import { addAutoLayout, alignSelection, distributeSelection } from '../actions/layoutActions';
import type { AlignEdge, DistributeAxis } from '../../document/layout/align';
import type { KeyCombo, Shortcut } from './editorShortcuts';
import type { ShortcutId } from './shortcutNames';

const alt = (code: string, shift = false): KeyCombo => ({ code, alt: true, shift });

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
];
