// Bottom bar: whether work is saved, whether the browser is offline, and the zoom level.
import { Flex, StatusLight, Text, View } from '@adobe/react-spectrum';
import { selectHasUnsavedChanges, useDocumentStore } from '../../document/documentStore';
import { messages } from '../messages';
import { useAutosaveStatusStore } from '../recovery/autosaveStatusStore';
import { ZoomMenu } from '../toolbar/ZoomMenu';
import { useOnlineStatus } from './useOnlineStatus';

const timeFormatter = new Intl.DateTimeFormat(undefined, { timeStyle: 'short' });

function AutosaveTime() {
  const lastAutosavedAt = useAutosaveStatusStore((state) => state.lastAutosavedAt);
  if (!lastAutosavedAt) return null;
  return <Text>{messages.status.autosavedAt(timeFormatter.format(lastAutosavedAt))}</Text>;
}

export function StatusBar() {
  const hasUnsavedChanges = useDocumentStore(selectHasUnsavedChanges);
  const isOnline = useOnlineStatus();
  return (
    <View
      gridArea="status"
      backgroundColor="gray-75"
      borderTopWidth="thin"
      borderColor="default"
      paddingX="size-150"
    >
      <Flex alignItems="center" height="100%" gap="size-200">
        <StatusLight variant={hasUnsavedChanges ? 'notice' : 'positive'}>
          {hasUnsavedChanges ? messages.status.unsaved : messages.status.allSaved}
        </StatusLight>
        {hasUnsavedChanges ? <AutosaveTime /> : null}
        <StatusLight variant={isOnline ? 'positive' : 'neutral'} role="status">
          {isOnline ? messages.status.online : messages.status.offline}
        </StatusLight>
        <View marginStart="auto">
          <ZoomMenu />
        </View>
      </Flex>
    </View>
  );
}
