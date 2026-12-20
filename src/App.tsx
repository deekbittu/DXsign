// Root component of DXH Studio: theme, toasts, file dialogs, and either the start screen or
// the editor window.
import { lazy, Suspense } from 'react';
import { ToastContainer } from '@adobe/react-spectrum';
import { CrashBoundary } from './ui/feedback/CrashBoundary';
import { FileDialogs } from './ui/files/FileDialogs';
import { StartScreen } from './ui/files/StartScreen';
import { useFileShortcuts } from './ui/files/useFileShortcuts';
import { RecoveryDialog } from './ui/recovery/RecoveryDialog';
import { useViewStore } from './ui/shell/viewStore';
import { DxsignProvider } from './ui/theme/DxsignProvider';

// The editor loads separately, so the start screen appears as fast as possible.
const AppShell = lazy(() =>
  import('./ui/shell/AppShell').then((module) => ({ default: module.AppShell })),
);

export function App() {
  const view = useViewStore((state) => state.view);
  useFileShortcuts(view === 'editor');
  return (
    <DxsignProvider>
      <ToastContainer />
      <CrashBoundary area="App">
        {view === 'editor' ? (
          <Suspense fallback={null}>
            <AppShell />
          </Suspense>
        ) : (
          <StartScreen />
        )}
        <FileDialogs />
        <RecoveryDialog />
      </CrashBoundary>
    </DxsignProvider>
  );
}
