// The Edit menu in the top bar: undo and redo (named after the change they take back),
// clipboard, selection, grouping and order, and the keyboard shortcuts dialog.
import type { Key } from 'react';
import {
  ActionButton,
  Item,
  Keyboard,
  Menu,
  MenuTrigger,
  Section,
  Text,
} from '@adobe/react-spectrum';
import { useDocumentStore } from '../../document/documentStore';
import {
  copySelection,
  cutSelection,
  duplicateSelection,
  pasteClipboard,
} from '../../editor/actions/clipboardActions';
import {
  arrangeSelection,
  groupSelection,
  ungroupSelection,
} from '../../editor/actions/layerActions';
import { copySelectionAsSvg } from '../../editor/actions/exportActions';
import { deleteSelection, selectAll } from '../../editor/actions/selectionActions';
import { booleanSelection, flattenSelection, toggleMask } from '../../editor/actions/vectorActions';
import { useEditorStore } from '../../editor/editorStore';
import { useShortcutDialogStore } from '../../editor/shortcuts/shortcutDialogStore';
import { shortcutLabel } from '../../editor/shortcuts/shortcutLabels';
import type { ShortcutId } from '../../editor/shortcuts/shortcutNames';
import { messages } from '../messages';

const text = messages.editMenu;

const ACTIONS: Record<string, () => unknown> = {
  undo: () => {
    useDocumentStore.getState().undo();
  },
  redo: () => {
    useDocumentStore.getState().redo();
  },
  copy: copySelection,
  cut: cutSelection,
  paste: pasteClipboard,
  duplicate: duplicateSelection,
  delete: deleteSelection,
  selectAll,
  group: groupSelection,
  ungroup: ungroupSelection,
  bringToFront: () => {
    arrangeSelection('front');
  },
  sendToBack: () => {
    arrangeSelection('back');
  },
  union: () => booleanSelection('union'),
  subtract: () => booleanSelection('subtract'),
  intersect: () => booleanSelection('intersect'),
  exclude: () => booleanSelection('exclude'),
  flatten: flattenSelection,
  mask: toggleMask,
  copyAsSvg: copySelectionAsSvg,
  shortcuts: () => {
    useShortcutDialogStore.getState().setOpen(true);
  },
};

const NEEDS_SELECTION = [
  'copy',
  'cut',
  'duplicate',
  'delete',
  'group',
  'bringToFront',
  'sendToBack',
  'flatten',
  'mask',
  'copyAsSvg',
];
const NEEDS_TWO = ['union', 'subtract', 'intersect', 'exclude'];

function runAction(key: Key) {
  void ACTIONS[String(key)]?.();
}

function entry(id: ShortcutId, label: string) {
  return (
    <Item key={id} textValue={label}>
      <Text>{label}</Text>
      <Keyboard>{shortcutLabel(id)}</Keyboard>
    </Item>
  );
}

function useDisabledKeys(): string[] {
  const undoLabel = useDocumentStore((state) => state.history.undoStack.at(-1)?.label ?? null);
  const canRedo = useDocumentStore((state) => state.history.redoStack.length > 0);
  const selectedCount = useEditorStore((state) => state.selectedIds.length);
  const hasSelection = selectedCount > 0;
  return [
    ...(selectedCount >= 2 ? [] : NEEDS_TWO),
    ...(undoLabel === null ? ['undo'] : []),
    ...(canRedo ? [] : ['redo']),
    ...(hasSelection ? [] : [...NEEDS_SELECTION, 'ungroup']),
  ];
}

export function EditMenu() {
  const undoLabel = useDocumentStore((state) => state.history.undoStack.at(-1)?.label ?? null);
  const redoLabel = useDocumentStore((state) => state.history.redoStack.at(-1)?.label ?? null);
  const disabledKeys = useDisabledKeys();
  return (
    <MenuTrigger>
      <ActionButton isQuiet>{text.title}</ActionButton>
      <Menu onAction={runAction} disabledKeys={disabledKeys}>
        <Section key="history">
          {entry('undo', text.undo(undoLabel))}
          {entry('redo', text.redo(redoLabel))}
        </Section>
        <Section key="clipboard">
          {entry('copy', text.copy)}
          {entry('copyAsSvg', text.copyAsSvg)}
          {entry('cut', text.cut)}
          {entry('paste', text.paste)}
          {entry('duplicate', text.duplicate)}
          {entry('delete', text.delete)}
          {entry('selectAll', text.selectAll)}
        </Section>
        <Section key="arrange">
          {entry('group', text.group)}
          {entry('ungroup', text.ungroup)}
          {entry('bringToFront', text.bringToFront)}
          {entry('sendToBack', text.sendToBack)}
        </Section>
        <Section key="vector">
          <Item key="union">{text.union}</Item>
          <Item key="subtract">{text.subtract}</Item>
          <Item key="intersect">{text.intersect}</Item>
          <Item key="exclude">{text.exclude}</Item>
          {entry('flatten', text.flatten)}
          <Item key="mask">{text.mask}</Item>
        </Section>
        <Section key="help">{entry('shortcuts', text.shortcuts)}</Section>
      </Menu>
    </MenuTrigger>
  );
}
