// The File menu in the top bar.
import type { Key } from 'react';
import { ActionButton, Item, Keyboard, Menu, MenuTrigger, Text } from '@adobe/react-spectrum';
import { importFromPicker } from '../../editor/actions/importActions';
import { shortcutLabel } from '../../editor/shortcuts/shortcutLabels';
import { messages } from '../messages';
import { useExportProjectDialogStore } from './ExportProjectDialog';
import { closeDesign, newDesign, openDesign, saveDesign } from './fileCommands';
import { FILE_SHORTCUT_LABELS } from './useFileShortcuts';

const FILE_MENU_ACTIONS: Record<string, () => Promise<unknown>> = {
  new: newDesign,
  open: openDesign,
  save: () => saveDesign('save'),
  saveAs: () => saveDesign('saveAs'),
  saveWithVersions: () => saveDesign('save', true),
  importFile: importFromPicker,
  exportReactProject: () => {
    useExportProjectDialogStore.getState().setOpen(true);
    return Promise.resolve();
  },
  close: closeDesign,
};

function runFileMenuAction(key: Key) {
  void FILE_MENU_ACTIONS[String(key)]?.();
}

export function FileMenu() {
  const text = messages.files;
  return (
    <MenuTrigger>
      <ActionButton isQuiet>{text.menuLabel}</ActionButton>
      <Menu onAction={runFileMenuAction}>
        <Item key="new" textValue={text.newDesign}>
          <Text>{text.newDesign}</Text>
        </Item>
        <Item key="open" textValue={text.open}>
          <Text>{text.open}</Text>
          <Keyboard>{FILE_SHORTCUT_LABELS.open}</Keyboard>
        </Item>
        <Item key="save" textValue={text.save}>
          <Text>{text.save}</Text>
          <Keyboard>{FILE_SHORTCUT_LABELS.save}</Keyboard>
        </Item>
        <Item key="saveAs" textValue={text.saveAs}>
          <Text>{text.saveAs}</Text>
          <Keyboard>{FILE_SHORTCUT_LABELS.saveAs}</Keyboard>
        </Item>
        <Item key="saveWithVersions" textValue={text.saveWithVersions}>
          <Text>{text.saveWithVersions}</Text>
        </Item>
        <Item key="importFile" textValue={text.importFile}>
          <Text>{text.importFile}</Text>
          <Keyboard>{shortcutLabel('importFile')}</Keyboard>
        </Item>
        <Item key="exportReactProject" textValue={text.exportReactProject}>
          <Text>{text.exportReactProject}</Text>
        </Item>
        <Item key="close" textValue={text.closeDesign}>
          <Text>{text.closeDesign}</Text>
        </Item>
      </Menu>
    </MenuTrigger>
  );
}
