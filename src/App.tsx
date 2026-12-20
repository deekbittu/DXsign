// Root component of DXsign: theme, toasts, and the main window.
import { ToastContainer } from '@adobe/react-spectrum';
import { CrashBoundary } from './ui/feedback/CrashBoundary';
import { AppShell } from './ui/shell/AppShell';
import { DxsignProvider } from './ui/theme/DxsignProvider';

export function App() {
  return (
    <DxsignProvider>
      <ToastContainer />
      <CrashBoundary area="App">
        <AppShell />
      </CrashBoundary>
    </DxsignProvider>
  );
}
