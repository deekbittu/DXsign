// The DXH Studio Spectrum theme: Spectrum's default theme plus the DXH Studio font and accent layer.
import { defaultTheme } from '@adobe/react-spectrum';
import type { Theme } from '@adobe/react-spectrum';
import './fonts.css';
import './dxsignTheme.css';

/** Brand accent, also used in the logo and app icons. */
export const DXSIGN_ACCENT_COLOR = '#0E9F9A';

/** CSS class that carries the DXH Studio overrides (see dxsignTheme.css). */
export const DXSIGN_THEME_CLASS = 'dxsign-theme';

export const dxsignTheme: Theme = {
  ...defaultTheme,
  global: { ...defaultTheme.global, [DXSIGN_THEME_CLASS]: DXSIGN_THEME_CLASS },
};
