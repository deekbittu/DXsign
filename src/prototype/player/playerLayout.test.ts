// Checks how the presentation view fits the device in the window and places overlays.
import { DEVICE_MARGIN_PX, layoutPlayer, placedRect, toPagePoint } from './playerLayout';

const screen = { frameId: 'home', bounds: { x: 1000, y: 0, width: 400, height: 800 } };
const sheet = {
  frameId: 'sheet',
  bounds: { x: 0, y: 0, width: 400, height: 200 },
  settings: { position: 'bottom' as const, closeOnOutsideClick: true, background: null },
};

describe('presentation layout', () => {
  it('fits a tall screen in a short window and never enlarges it', () => {
    const small = layoutPlayer(
      { width: 1200, height: 500 + DEVICE_MARGIN_PX * 2 },
      null,
      screen,
      [],
    );
    expect(small.scale).toBeCloseTo(500 / 800);
    const big = layoutPlayer({ width: 3000, height: 3000 }, null, screen, []);
    expect(big.scale).toBe(1);
    expect(big.device).toEqual({ x: 1300, y: 1100, width: 400, height: 800 });
  });

  it('puts a bottom overlay at the bottom of the device and maps clicks to the page', () => {
    const layout = layoutPlayer({ width: 3000, height: 3000 }, null, screen, [sheet]);
    const [, overlay] = layout.placements;
    if (!overlay) throw new Error('No overlay placement');
    expect(placedRect(layout, overlay)).toEqual({ x: 1300, y: 1700, width: 400, height: 200 });
    expect(toPagePoint(layout, overlay, { x: 1310, y: 1720 })).toEqual({ x: 10, y: 20 });
  });
});
