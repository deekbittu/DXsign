// Wraps the app in React Spectrum with the DXH Studio theme, the chosen color scheme
// and the compact "medium" scale used on desktop.
import type { ReactNode } from 'react';
import { Provider } from '@adobe/react-spectrum';
import { dxsignTheme } from './dxsignTheme';
import { useThemeStore } from './themeStore';

const APP_LOCALE = 'en-US';

export function DxsignProvider({ children }: { children: ReactNode }) {
  const colorScheme = useThemeStore((state) => state.colorScheme);
  return (
    <Provider
      theme={dxsignTheme}
      colorScheme={colorScheme}
      scale="medium"
      locale={APP_LOCALE}
      minHeight="100vh"
    >
      {children}
    </Provider>
  );
}
