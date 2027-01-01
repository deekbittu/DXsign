// The main window layout: top bar, layers panel, canvas, properties panel and status bar.
// Each area has its own crash boundary so one broken panel doesn't take down the rest.
import { Grid } from '@adobe/react-spectrum';
import { CanvasView } from '../../editor/CanvasView';
import { CrashBoundary } from '../feedback/CrashBoundary';
import { PresentationView } from '../prototype/PresentationView';
import { useAutosave } from '../recovery/useAutosave';
import { LayersPanel } from './LayersPanel';
import { PropertiesPanel } from './PropertiesPanel';
import { StatusBar } from './StatusBar';
import { TopBar } from './TopBar';

const SIDE_PANEL_WIDTH = 'size-3000';

export function AppShell() {
  useAutosave();
  return (
    <Grid
      areas={['top top top', 'layers canvas properties', 'status status status']}
      columns={[SIDE_PANEL_WIDTH, '1fr', SIDE_PANEL_WIDTH]}
      // minmax(0, …) keeps a long layers list from stretching the middle row past the window.
      rows={['size-600', 'minmax(0, 1fr)', 'size-400']}
      height="100vh"
    >
      <CrashBoundary area="Top bar">
        <TopBar />
      </CrashBoundary>
      <CrashBoundary area="Layers panel">
        <LayersPanel />
      </CrashBoundary>
      <CrashBoundary area="Canvas">
        <CanvasView />
      </CrashBoundary>
      <CrashBoundary area="Properties panel">
        <PropertiesPanel />
      </CrashBoundary>
      <CrashBoundary area="Status bar">
        <StatusBar />
      </CrashBoundary>
      <CrashBoundary area="Presentation">
        <PresentationView />
      </CrashBoundary>
    </Grid>
  );
}
