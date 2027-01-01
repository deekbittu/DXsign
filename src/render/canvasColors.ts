// Canvas colors for each theme: a neutral surface that makes designs easy to see, and the
// colors of the editor's own marks (selection, guides, grids) drawn on top of the design.
import type { DxsignColorScheme } from '../ui/theme/themeStore';
import { DXSIGN_ACCENT_COLOR } from '../ui/theme/dxsignTheme';

export const CANVAS_BACKGROUND_COLORS: Readonly<Record<DxsignColorScheme, string>> = {
  dark: '#1b1b1b',
  light: '#ececec',
};

export interface OverlayColors {
  readonly selection: string;
  readonly guide: string;
  readonly label: string;
  readonly pixelGrid: string;
  readonly handleFill: string;
  /** Inspect mode's measurement lines and their labels. */
  readonly measure: string;
  /** The Ready for dev badge above marked frames. */
  readonly ready: string;
}

export const OVERLAY_COLORS: Readonly<Record<DxsignColorScheme, OverlayColors>> = {
  dark: {
    selection: DXSIGN_ACCENT_COLOR,
    guide: '#ff5a8a',
    label: '#a8a8a8',
    pixelGrid: '#ffffff1a',
    handleFill: '#ffffff',
    measure: '#ff4d4f',
    ready: '#2d9d78',
  },
  light: {
    selection: DXSIGN_ACCENT_COLOR,
    guide: '#e0245e',
    label: '#6e6e6e',
    pixelGrid: '#0000001a',
    handleFill: '#ffffff',
    measure: '#e5322d',
    ready: '#12805c',
  },
};
