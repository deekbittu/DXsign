// Top bar: logo, File and Edit menus, document name, tools, Present and app-level buttons.
// Boards have nothing to present, so they show voting and a timer instead of Present.
import { Flex, View } from '@adobe/react-spectrum';
import { DxsignLogo } from '../brand/DxsignLogo';
import { EditMenu } from '../files/EditMenu';
import { ExportProjectDialog } from '../files/ExportProjectDialog';
import { FileMenu } from '../files/FileMenu';
import { PrototypeDialog } from '../files/PrototypeDialog';
import { ImportReportDialog } from '../dialogs/ImportReportDialog';
import { MissingFontsDialog } from '../dialogs/MissingFontsDialog';
import { ShortcutsDialog } from '../dialogs/ShortcutsDialog';
import { PresentButton } from '../prototype/PresentButton';
import { SettingsButton } from '../settings/SettingsDialog';
import { ThemeToggleButton } from '../theme/ThemeToggleButton';
import { ToolBar } from '../toolbar/ToolBar';
import { DocumentNameField } from './DocumentNameField';
import { useIsBoard } from '../../whiteboard/editing/boardMode';
import { TimerButton } from '../whiteboard/TimerButton';
import { VotingButton } from '../whiteboard/VotingButton';
import { TemplatesDialog } from '../whiteboard/TemplatesDialog';

const TOP_BAR_LOGO_SIZE = 24;

export function TopBar() {
  const isBoard = useIsBoard();
  return (
    <View
      gridArea="top"
      backgroundColor="gray-75"
      borderBottomWidth="thin"
      borderColor="default"
      paddingX="size-150"
    >
      <Flex alignItems="center" height="100%" gap="size-150">
        <DxsignLogo size={TOP_BAR_LOGO_SIZE} />
        <FileMenu />
        <EditMenu />
        <DocumentNameField />
        <ToolBar />
        <Flex marginStart="auto" alignItems="center">
          {isBoard ? <VotingButton /> : null}
          {isBoard ? <TimerButton /> : <PresentButton />}
          <ThemeToggleButton />
          <SettingsButton />
        </Flex>
        <ShortcutsDialog />
        <MissingFontsDialog />
        <ImportReportDialog />
        <ExportProjectDialog />
        <PrototypeDialog />
        <TemplatesDialog />
      </Flex>
    </View>
  );
}
