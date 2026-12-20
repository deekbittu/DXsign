// Root component of DXsign: theme, toasts, file dialogs, and either the start screen or
// the editor window.
import { ToastContainer } from '@adobe/react-spectrum';
import { CrashBoundary } from './ui/feedback/CrashBoundary';
import { FileDialogs } from './ui/files/FileDialogs';
import { StartScreen } from './ui/files/StartScreen';
import { useFileShortcuts } from './ui/files/useFileShortcuts';
import { RecoveryDialog } from './ui/recovery/RecoveryDialog';
import { AppShell } from './ui/shell/AppShell';
import { useViewStore } from './ui/shell/viewStore';
import { DxsignProvider } from './ui/theme/DxsignProvider';

export function App() {
  const view = useViewStore((state) => state.view);
  useFileShortcuts(view === 'editor');
  return (
    <DxsignProvider>
      <ToastContainer />
      <CrashBoundary area="App">
        {view === 'editor' ? <AppShell /> : <StartScreen />}
        <FileDialogs />
        <RecoveryDialog />
      </CrashBoundary>
    </DxsignProvider>
  );
}
