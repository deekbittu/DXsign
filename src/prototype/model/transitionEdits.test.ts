// Checks that transition edits keep a direction and a custom curve where needed.
import { INSTANT_TRANSITION } from './reactionDefaults';
import {
  DEFAULT_CURVE,
  DEFAULT_DIRECTION,
  withCurvePoint,
  withEasingType,
  withTransitionType,
} from './transitionEdits';

describe('transition edits', () => {
  it('adds a direction to moving transitions and drops it from the others', () => {
    const push = withTransitionType(INSTANT_TRANSITION, 'push');
    expect(push.direction).toBe(DEFAULT_DIRECTION);
    expect(withTransitionType({ ...push, direction: 'up' }, 'slide-in').direction).toBe('up');
    expect(withTransitionType(push, 'dissolve')).not.toHaveProperty('direction');
  });

  it('gives custom easing a curve that can be changed point by point', () => {
    const custom = withEasingType(INSTANT_TRANSITION, 'custom');
    expect(custom.easing.curve).toEqual(DEFAULT_CURVE);
    expect(withCurvePoint(custom, 1, 1.4).easing.curve).toEqual([0.25, 1.4, 0.25, 1]);
    expect(withEasingType(custom, 'linear').easing).toEqual({ type: 'linear' });
  });
});
