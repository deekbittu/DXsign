// Draws one ruler on a 2D canvas: background, marks with page coordinates, and a band
// showing where the selection is.
import type { Rect } from '../../document/geometry/rect';
import type { DxsignColorScheme } from '../../ui/theme/themeStore';
import { DXSIGN_ACCENT_COLOR } from '../../ui/theme/dxsignTheme';
import type { Camera, ViewportSize } from '../camera/camera';
import { rulerMarks, rulerStep } from './rulerTicks';

export const RULER_SIZE_PX = 20;
const MARK_LENGTH_PX = 6;
const LABEL_OFFSET_PX = 3;
const LABEL_BASELINE_PX = 11;
const LABEL_FONT = '10px "IBM Plex Sans", sans-serif';
const SELECTION_ALPHA = 0.25;

interface RulerColors {
  readonly background: string;
  readonly mark: string;
}

export const RULER_COLORS: Readonly<Record<DxsignColorScheme, RulerColors>> = {
  dark: { background: '#232323', mark: '#8f8f8f' },
  light: { background: '#f5f5f5', mark: '#6e6e6e' },
};

export interface RulerInput {
  readonly orientation: 'horizontal' | 'vertical';
  readonly camera: Camera;
  readonly viewport: ViewportSize;
  readonly selection: Rect | null;
  readonly colors: RulerColors;
}

function prepare(canvas: HTMLCanvasElement, length: number, isHorizontal: boolean) {
  const ratio = window.devicePixelRatio;
  canvas.width = Math.round((isHorizontal ? length : RULER_SIZE_PX) * ratio);
  canvas.height = Math.round((isHorizontal ? RULER_SIZE_PX : length) * ratio);
  const context = canvas.getContext('2d');
  context?.scale(ratio, ratio);
  return context;
}

/** Moves a line to the middle of a device pixel so 1-pixel marks stay sharp. */
const PIXEL_CENTER = 0.5;

function drawSelectionBand(
  context: CanvasRenderingContext2D,
  input: RulerInput,
  isHorizontal: boolean,
) {
  if (!input.selection) return;
  const { zoom } = input.camera;
  const offset = isHorizontal ? input.camera.offsetX : input.camera.offsetY;
  const start = (isHorizontal ? input.selection.x : input.selection.y) * zoom + offset;
  const size = (isHorizontal ? input.selection.width : input.selection.height) * zoom;
  context.globalAlpha = SELECTION_ALPHA;
  context.fillStyle = DXSIGN_ACCENT_COLOR;
  if (isHorizontal) context.fillRect(start, 0, size, RULER_SIZE_PX);
  else context.fillRect(0, start, RULER_SIZE_PX, size);
  context.globalAlpha = 1;
}

function drawMark(
  context: CanvasRenderingContext2D,
  value: number,
  position: number,
  isHorizontal: boolean,
) {
  context.beginPath();
  if (isHorizontal) {
    context.moveTo(position, RULER_SIZE_PX - MARK_LENGTH_PX);
    context.lineTo(position, RULER_SIZE_PX);
    context.stroke();
    context.fillText(String(value), position + LABEL_OFFSET_PX, LABEL_BASELINE_PX);
    return;
  }
  context.moveTo(RULER_SIZE_PX - MARK_LENGTH_PX, position);
  context.lineTo(RULER_SIZE_PX, position);
  context.stroke();
  context.save();
  context.translate(LABEL_BASELINE_PX, position - LABEL_OFFSET_PX);
  context.rotate(-Math.PI / 2);
  context.fillText(String(value), 0, 0);
  context.restore();
}

export function drawRuler(canvas: HTMLCanvasElement, input: RulerInput): void {
  const isHorizontal = input.orientation === 'horizontal';
  const length = isHorizontal ? input.viewport.width : input.viewport.height;
  const context = prepare(canvas, length, isHorizontal);
  if (!context || length <= 0) return;
  const { zoom } = input.camera;
  const offset = isHorizontal ? input.camera.offsetX : input.camera.offsetY;
  context.fillStyle = input.colors.background;
  context.fillRect(
    0,
    0,
    isHorizontal ? length : RULER_SIZE_PX,
    isHorizontal ? RULER_SIZE_PX : length,
  );
  drawSelectionBand(context, input, isHorizontal);
  context.strokeStyle = input.colors.mark;
  context.fillStyle = input.colors.mark;
  context.font = LABEL_FONT;
  for (const value of rulerMarks(-offset / zoom, (length - offset) / zoom, rulerStep(zoom))) {
    drawMark(context, value, Math.round(value * zoom + offset) + PIXEL_CENTER, isHorizontal);
  }
}
