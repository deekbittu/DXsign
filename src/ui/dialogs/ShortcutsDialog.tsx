// The keyboard shortcuts dialog (Ctrl/Cmd+/ or Edit > Keyboard shortcuts). It lists the
// editor's own shortcut table, so it can never disagree with what the keys do.
import {
  Button,
  ButtonGroup,
  Content,
  Dialog,
  DialogContainer,
  Divider,
  Flex,
  Grid,
  Heading,
  Keyboard,
  Text,
  View,
} from '@adobe/react-spectrum';
import { EDITOR_SHORTCUTS } from '../../editor/shortcuts/editorShortcuts';
import { useShortcutDialogStore } from '../../editor/shortcuts/shortcutDialogStore';
import { comboLabel } from '../../editor/shortcuts/shortcutLabels';
import { SHORTCUT_GROUPS, type ShortcutGroup } from '../../editor/shortcuts/shortcutNames';
import { messages } from '../messages';

const text = messages.shortcuts;

function ShortcutGroupList({ group }: { group: Exclude<ShortcutGroup, 'hidden'> }) {
  const shortcuts = EDITOR_SHORTCUTS.filter((shortcut) => shortcut.group === group);
  return (
    <View>
      <Heading level={3} marginTop={0} marginBottom="size-100">
        {text.groups[group]}
      </Heading>
      <Grid columns={['1fr', 'auto']} columnGap="size-200" rowGap="size-75" width="100%">
        {shortcuts.flatMap((shortcut) => [
          <Text key={`${shortcut.id}-name`}>{text.names[shortcut.id]}</Text>,
          <Keyboard key={`${shortcut.id}-keys`}>
            {shortcut.combos.map((combo) => comboLabel(combo)).join('  ')}
          </Keyboard>,
        ])}
      </Grid>
    </View>
  );
}

function ShortcutsContent({ onClose }: { onClose: () => void }) {
  return (
    <Dialog size="L">
      <Heading>{text.title}</Heading>
      <Divider />
      <Content>
        <Flex wrap gap="size-400">
          {SHORTCUT_GROUPS.map((group) => (
            <View key={group} width="size-3000">
              <ShortcutGroupList group={group} />
            </View>
          ))}
        </Flex>
      </Content>
      <ButtonGroup>
        <Button variant="secondary" onPress={onClose}>
          {text.close}
        </Button>
      </ButtonGroup>
    </Dialog>
  );
}

export function ShortcutsDialog() {
  const isOpen = useShortcutDialogStore((state) => state.isOpen);
  const close = () => {
    useShortcutDialogStore.getState().setOpen(false);
  };
  return (
    <DialogContainer onDismiss={close}>
      {isOpen ? <ShortcutsContent onClose={close} /> : null}
    </DialogContainer>
  );
}
