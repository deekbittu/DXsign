// Checks how presentation actions change what is shown, and that Back undoes navigation
// and closes overlays.
import { applyAction, startState, visibleFrames } from './playerState';

const go = (destinationId: string) => ({ type: 'navigate' as const, destinationId });
const open = (destinationId: string) => ({ type: 'open-overlay' as const, destinationId });

describe('presentation state', () => {
  it('navigates and goes back with the overlays that were open', () => {
    let state = startState('home');
    state = applyAction(state, open('menu'));
    state = applyAction(state, go('details'));
    expect(visibleFrames(state)).toEqual(['details']);
    state = applyAction(state, { type: 'back' });
    expect(visibleFrames(state)).toEqual(['home', 'menu']);
    state = applyAction(state, { type: 'back' });
    expect(visibleFrames(state)).toEqual(['home']);
  });

  it('opens, swaps and closes overlays', () => {
    let state = applyAction(startState('home'), open('menu'));
    expect(applyAction(state, open('menu'))).toBe(state);
    state = applyAction(state, { type: 'swap-overlay', destinationId: 'sheet' });
    expect(visibleFrames(state)).toEqual(['home', 'sheet']);
    state = applyAction(state, { type: 'close-overlay' });
    expect(visibleFrames(state)).toEqual(['home']);
  });

  it('leaves the view alone for links and scrolling', () => {
    const state = startState('home');
    expect(applyAction(state, { type: 'open-url', url: 'https://example.com' })).toBe(state);
    expect(applyAction(state, go('home'))).toBe(state);
  });
});
