// The Settings dialog with its three sections, opened from a gear button.
import {
  ActionButton,
  Content,
  Dialog,
  DialogTrigger,
  Divider,
  Heading,
  Item,
  TabList,
  TabPanels,
  Tabs,
} from '@adobe/react-spectrum';
import Settings from '@spectrum-icons/workflow/Settings';
import { messages } from '../messages';
import { AppearanceSettings } from './AppearanceSettings';
import { ErrorLogSettings } from './ErrorLogSettings';
import { StorageSettings } from './StorageSettings';

const text = messages.settings;

export function SettingsButton() {
  return (
    <DialogTrigger type="modal" isDismissable>
      <ActionButton isQuiet aria-label={text.open}>
        <Settings />
      </ActionButton>
      <Dialog size="L">
        <Heading>{text.title}</Heading>
        <Divider />
        <Content>
          <Tabs aria-label={text.title}>
            <TabList>
              <Item key="appearance">{text.tabs.appearance}</Item>
              <Item key="storage">{text.tabs.storage}</Item>
              <Item key="errorLog">{text.tabs.errorLog}</Item>
            </TabList>
            <TabPanels marginTop="size-200">
              <Item key="appearance">
                <AppearanceSettings />
              </Item>
              <Item key="storage">
                <StorageSettings />
              </Item>
              <Item key="errorLog">
                <ErrorLogSettings />
              </Item>
            </TabPanels>
          </Tabs>
        </Content>
      </Dialog>
    </DialogTrigger>
  );
}
