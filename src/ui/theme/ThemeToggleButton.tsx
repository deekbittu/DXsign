// Button that switches between the dark and light themes.
import { ActionButton, Text } from '@adobe/react-spectrum';
import Light from '@spectrum-icons/workflow/Light';
import Moon from '@spectrum-icons/workflow/Moon';
import { messages } from '../messages';
import { useThemeStore } from './themeStore';

export function ThemeToggleButton() {
  const colorScheme = useThemeStore((state) => state.colorScheme);
  const toggleColorScheme = useThemeStore((state) => state.toggleColorScheme);
  const isDark = colorScheme === 'dark';
  return (
    <ActionButton isQuiet onPress={toggleColorScheme}>
      {isDark ? <Light /> : <Moon />}
      <Text>{isDark ? messages.theme.switchToLight : messages.theme.switchToDark}</Text>
    </ActionButton>
  );
}
