// Top bar: logo, document name and app-level buttons.
import { Flex, View } from '@adobe/react-spectrum';
import { DxsignLogo } from '../brand/DxsignLogo';
import { ThemeToggleButton } from '../theme/ThemeToggleButton';
import { DocumentNameField } from './DocumentNameField';

const TOP_BAR_LOGO_SIZE = 24;

export function TopBar() {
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
        <DocumentNameField />
        <View marginStart="auto">
          <ThemeToggleButton />
        </View>
      </Flex>
    </View>
  );
}
