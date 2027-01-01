// Checks easing curves, where screens are during each kind of transition, and which
// frames move.
import type { Transition } from '../model/reactionTypes';
import { ease } from './easing';
import { transitionLayers } from './transitionLayers';
import { SLIDE_SHIFT, transitionMotion } from './transitionMotion';

const device = { x: 0, y: 0, width: 400, height: 800 };
const of = (type: Transition['type'], direction?: Transition['direction']): Transition => ({
  type,
  ...(direction ? { direction } : {}),
  durationMs: 300,
  easing: { type: 'linear' },
});

describe('easing', () => {
  it('starts at 0, ends at 1 and follows each curve', () => {
    expect(ease({ type: 'linear' }, 0.25)).toBeCloseTo(0.25, 3);
    expect(ease({ type: 'ease-in' }, 0.5)).toBeLessThan(0.5);
    expect(ease({ type: 'ease-out' }, 0.5)).toBeGreaterThan(0.5);
    expect(ease({ type: 'ease-in-out' }, 0)).toBe(0);
    expect(ease({ type: 'custom', curve: [0.3, 1.5, 0.7, 1] }, 0.6)).toBeGreaterThan(1);
    expect(ease({ type: 'ease-out' }, 2)).toBe(1);
  });
});

describe('transition motion', () => {
  it('fades, moves, pushes and slides the screens', () => {
    expect(transitionMotion(of('dissolve'), device, 0.5).arriving.alpha).toBe(0.5);
    expect(transitionMotion(of('move-in', 'left'), device, 0).arriving.dx).toBe(400);
    expect(transitionMotion(of('move-in', 'up'), device, 0.5).arriving.dy).toBe(400);
    const push = transitionMotion(of('push', 'right'), device, 0.25);
    expect([push.leaving.dx, push.arriving.dx]).toEqual([100, -300]);
    const slide = transitionMotion(of('slide-in'), device, 1);
    expect(slide.leaving.dx).toBe(-400 * SLIDE_SHIFT);
    expect(slide.arriving.dx).toBeCloseTo(0);
    const out = transitionMotion(of('move-out', 'down'), device, 0.5);
    expect([out.leaving.dy, out.leaving.onTop]).toEqual([400, true]);
  });
});

describe('transition layers', () => {
  it('moves whole screens, or only the overlay that opens or closes', () => {
    const home = { screenId: 'a', overlayIds: [] };
    const menu = { screenId: 'a', overlayIds: ['m'] };
    expect(transitionLayers(home, { screenId: 'b', overlayIds: [] })).toEqual({
      still: [],
      leaving: ['a'],
      arriving: ['b'],
    });
    expect(transitionLayers(home, menu)).toEqual({ still: ['a'], leaving: [], arriving: ['m'] });
    expect(transitionLayers(menu, home)).toEqual({ still: ['a'], leaving: ['m'], arriving: [] });
  });
});
