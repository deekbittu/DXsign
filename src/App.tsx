// Root component of DXsign: applies the theme and shows the app.
// The full app shell (panels, canvas, status bar) is built in a later step.
import { Flex, Heading, Text, ToastContainer, View } from '@adobe/react-spectrum';
import { CrashBoundary } from './ui/feedback/CrashBoundary';
import { DxsignLogo } from './ui/brand/DxsignLogo';
import { messages } from './ui/messages';
import { DxsignProvider } from './ui/theme/DxsignProvider';
import { ThemeToggleButton } from './ui/theme/ThemeToggleButton';

const HEADER_LOGO_SIZE = 32;

export function App() {
  return (
    <DxsignProvider>
      <ToastContainer />
      <CrashBoundary area="App">
        <View padding="size-200">
          <Flex alignItems="center" gap="size-150">
            <DxsignLogo size={HEADER_LOGO_SIZE} />
            <Heading level={1}>{messages.app.name}</Heading>
            <Text>{messages.app.tagline}</Text>
            <ThemeToggleButton />
          </Flex>
        </View>
      </CrashBoundary>
    </DxsignProvider>
  );
}
