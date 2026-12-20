// The list of recent files on the start screen, newest first.
import { ActionButton, Flex, Text, View } from '@adobe/react-spectrum';
import Close from '@spectrum-icons/workflow/Close';
import FileTxt from '@spectrum-icons/workflow/FileTxt';
import type { RecentFile } from '../../platform/platformAdapter';
import { messages } from '../messages';
import { openRecentDesign } from './fileCommands';

const dateFormatter = new Intl.DateTimeFormat(undefined, {
  dateStyle: 'medium',
  timeStyle: 'short',
});

interface RecentFilesListProps {
  recentFiles: readonly RecentFile[];
  onRemove: (id: number) => void;
}

export function RecentFilesList({ recentFiles, onRemove }: RecentFilesListProps) {
  return (
    <View
      elementType="ul"
      aria-label={messages.recentFiles.listLabel}
      UNSAFE_style={{ listStyle: 'none', padding: 0, margin: 0 }}
    >
      {recentFiles.map((recent) => (
        <View elementType="li" key={recent.id} borderBottomWidth="thin" borderColor="default">
          <Flex alignItems="center" gap="size-100">
            <ActionButton isQuiet flexGrow={1} onPress={() => void openRecentDesign(recent)}>
              <FileTxt />
              <Text>{recent.name}</Text>
            </ActionButton>
            <Text UNSAFE_style={{ opacity: 0.7 }}>
              {messages.recentFiles.openedAt(dateFormatter.format(new Date(recent.openedAt)))}
            </Text>
            <ActionButton
              isQuiet
              aria-label={messages.recentFiles.remove(recent.name)}
              onPress={() => {
                onRemove(recent.id);
              }}
            >
              <Close />
            </ActionButton>
          </Flex>
        </View>
      ))}
    </View>
  );
}
