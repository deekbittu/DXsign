// Settings → Appearance: choose the dark or light theme.
import { Radio, RadioGroup } from '@adobe/react-spectrum';
import { messages } from '../messages';
import { useThemeStore } from '../theme/themeStore';

export function AppearanceSettings() {
  const colorScheme = useThemeStore((state) => state.colorScheme);
  const setColorScheme = useThemeStore((state) => state.setColorScheme);
  const text = messages.settings;
  return (
    <RadioGroup
      label={text.themeLabel}
      value={colorScheme}
      onChange={(value) => {
        setColorScheme(value === 'light' ? 'light' : 'dark');
      }}
    >
      <Radio value="dark">{text.themeDark}</Radio>
      <Radio value="light">{text.themeLight}</Radio>
    </RadioGroup>
  );
}
