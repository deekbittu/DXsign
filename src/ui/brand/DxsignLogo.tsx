// The DXH Studio logo: a teal rounded square with a "DX" monogram drawn from simple strokes.
import { DXSIGN_ACCENT_COLOR } from '../theme/dxsignTheme';
import { messages } from '../messages';

const LOGO_VIEWBOX = '0 0 64 64';
const LOGO_CORNER_RADIUS = 14;
const LOGO_STROKE_WIDTH = 5;
const DEFAULT_LOGO_SIZE = 24;

export function DxsignLogo({ size = DEFAULT_LOGO_SIZE }: { size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox={LOGO_VIEWBOX}
      role="img"
      aria-label={messages.app.logoLabel}
    >
      <rect width="64" height="64" rx={LOGO_CORNER_RADIUS} fill={DXSIGN_ACCENT_COLOR} />
      <path
        d="M12 18h8a14 14 0 0 1 0 28h-8z"
        fill="none"
        stroke="#fff"
        strokeWidth={LOGO_STROKE_WIDTH}
        strokeLinejoin="round"
      />
      <path
        d="M36 18l16 28M52 18L36 46"
        fill="none"
        stroke="#fff"
        strokeWidth={LOGO_STROKE_WIDTH}
        strokeLinecap="round"
      />
    </svg>
  );
}
