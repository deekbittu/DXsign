// The screen DXH Studio opens with: create a design or a board, open a file, or pick a
// recent file.
import { Button, ButtonGroup, Flex, Heading, View } from '@adobe/react-spectrum';
import { DxsignLogo } from '../brand/DxsignLogo';
import { EmptyState } from '../empty/EmptyState';
import { RecentFilesIllustration } from '../empty/illustrations';
import { messages } from '../messages';
import { SettingsButton } from '../settings/SettingsDialog';
import { newBoard, newDesign, openDesign } from './fileCommands';
import { RecentFilesList } from './RecentFilesList';
import { useRecentFiles } from './useRecentFiles';

const START_LOGO_SIZE = 48;
const START_CONTENT_WIDTH = 'size-6000';

function StartActions() {
  return (
    <ButtonGroup>
      <Button variant="accent" onPress={() => void newDesign()}>
        {messages.recentFiles.createNew}
      </Button>
      <Button variant="secondary" onPress={() => void newBoard()}>
        {messages.recentFiles.createBoard}
      </Button>
      <Button variant="secondary" onPress={() => void openDesign()}>
        {messages.recentFiles.openFile}
      </Button>
    </ButtonGroup>
  );
}

export function StartScreen() {
  const { recentFiles, remove } = useRecentFiles();
  const hasRecentFiles = recentFiles !== null && recentFiles.length > 0;
  return (
    <View height="100vh" overflow="auto" padding="size-400">
      <Flex direction="column" gap="size-300" width={START_CONTENT_WIDTH} marginX="auto">
        <Flex alignItems="center" gap="size-150">
          <DxsignLogo size={START_LOGO_SIZE} />
          <Heading level={1}>{messages.app.name}</Heading>
          <View marginStart="auto">
            <SettingsButton />
          </View>
        </Flex>
        {hasRecentFiles ? <StartActions /> : null}
        {hasRecentFiles ? (
          <View>
            <Heading level={2}>{messages.recentFiles.title}</Heading>
            <RecentFilesList recentFiles={recentFiles} onRemove={(id) => void remove(id)} />
          </View>
        ) : null}
        {recentFiles?.length === 0 ? (
          <EmptyState
            illustration={<RecentFilesIllustration />}
            title={messages.recentFiles.empty}
            next={<StartActions />}
          />
        ) : null}
      </Flex>
    </View>
  );
}
