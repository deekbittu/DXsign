// The four Settings sections as tabs.
import { Item, TabList, TabPanels, Tabs } from '@adobe/react-spectrum';
import { messages } from '../messages';
import { AppearanceSettings } from './AppearanceSettings';
import { ErrorLogSettings } from './ErrorLogSettings';
import { StorageSettings } from './StorageSettings';
import { WhiteboardSettings } from './WhiteboardSettings';

const text = messages.settings;

export function SettingsTabs() {
  return (
    <Tabs aria-label={text.title}>
      <TabList>
        <Item key="appearance">{text.tabs.appearance}</Item>
        <Item key="whiteboard">{text.tabs.whiteboard}</Item>
        <Item key="storage">{text.tabs.storage}</Item>
        <Item key="errorLog">{text.tabs.errorLog}</Item>
      </TabList>
      <TabPanels marginTop="size-200">
        <Item key="appearance">
          <AppearanceSettings />
        </Item>
        <Item key="whiteboard">
          <WhiteboardSettings />
        </Item>
        <Item key="storage">
          <StorageSettings />
        </Item>
        <Item key="errorLog">
          <ErrorLogSettings />
        </Item>
      </TabPanels>
    </Tabs>
  );
}
