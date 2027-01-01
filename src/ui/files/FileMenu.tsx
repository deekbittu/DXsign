// The File menu in the top bar.
import type { Key } from 'react';
import { ActionButton, Item, Keyboard, Menu, MenuTrigger, Text } from '@adobe/react-spectrum';
import { importFromPicker } from '../../editor/actions/importActions';
import { shortcutLabel } from '../../editor/shortcuts/shortcutLabels';
import { messages } from '../messages';
import { useExportProjectDialogStore } from './ExportProjectDialog';
import { closeDesign, newDesign, openDesign, saveDesign } from './fileCommands';
import { usePrototypeDialogStore } from './PrototypeDialog';
import { FILE_SHORTCUT_LABELS } from './useFileShortcuts';

const FILE_MENU_ACTIONS: Record<string, () => Promise<unknown>> = {
  new: newDesign,
  open: openDesign,
  save: () => saveDesign('save'),
  saveAs: () => saveDesign('saveAs'),
  saveWithVersions: () => saveDesign('save', true),
  importFile: importFromPicker,
  exportHtmlPrototype: () => {
    usePrototypeDialogStore.getState().setOpen(true);
    return Promise.resolve();
  },
  exportReactProject: () => {
    useExportProjectDialogStore.getState().setOpen(true);
    return Promise.resolve();
  },
  close: closeDesign,
};

function runFileMenuAction(key: Key) {
  void FILE_MENU_ACTIONS[String(key)]?.();
}

interface FileMenuEntry {
  readonly key: string;
  readonly label: string;
  readonly shortcut?: string;
}

function fileMenuEntries(): FileMenuEntry[] {
  const text = messages.files;
  return [
    { key: 'new', label: text.newDesign },
    { key: 'open', label: text.open, shortcut: FILE_SHORTCUT_LABELS.open },
    { key: 'save', label: text.save, shortcut: FILE_SHORTCUT_LABELS.save },
    { key: 'saveAs', label: text.saveAs, shortcut: FILE_SHORTCUT_LABELS.saveAs },
    { key: 'saveWithVersions', label: text.saveWithVersions },
    { key: 'importFile', label: text.importFile, shortcut: shortcutLabel('importFile') },
    { key: 'exportHtmlPrototype', label: text.exportHtmlPrototype },
    { key: 'exportReactProject', label: text.exportReactProject },
    { key: 'close', label: text.closeDesign },
  ];
}

export function FileMenu() {
  return (
    <MenuTrigger>
      <ActionButton isQuiet>{messages.files.menuLabel}</ActionButton>
      <Menu onAction={runFileMenuAction} items={fileMenuEntries()}>
        {(entry) => (
          <Item key={entry.key} textValue={entry.label}>
            <Text>{entry.label}</Text>
            {entry.shortcut ? <Keyboard>{entry.shortcut}</Keyboard> : null}
          </Item>
        )}
      </Menu>
    </MenuTrigger>
  );
}
