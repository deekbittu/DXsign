// Checks switching a link's trigger and action: each switch fills in a complete, valid
// value, and links only go to frames other than the one the layer sits in.
import { sampleDesign } from '../../testing/sampleDesign';
import { newNavigateReaction } from './reactionDefaults';
import {
  actionOfType,
  DEFAULT_DELAY_MS,
  isValidLinkUrl,
  linkableFrames,
  scrollTargets,
  triggerOfType,
} from './reactionEdits';

describe('link edits', () => {
  it('fills in a delay or a key when the trigger changes', () => {
    expect(triggerOfType('delay', { type: 'click' })).toEqual({
      type: 'delay',
      delayMs: DEFAULT_DELAY_MS,
    });
    expect(triggerOfType('key', { type: 'click' })).toMatchObject({ type: 'key' });
    const keyed = { type: 'key' as const, key: 'a' };
    expect(triggerOfType('key', keyed)).toBe(keyed);
  });

  it('keeps or finds a destination when the action changes', () => {
    const { document, pageId, frame, inner, loose } = sampleDesign();
    const context = { document, pageId, fromId: loose.id };
    const navigate = newNavigateReaction(frame.id).action;
    expect(actionOfType('open-overlay', navigate, context)).toEqual({
      type: 'open-overlay',
      destinationId: frame.id,
    });
    expect(actionOfType('back', navigate, context)).toEqual({ type: 'back' });
    expect(actionOfType('navigate', { type: 'back' }, { ...context, fromId: inner.id })).toBeNull();
  });

  it('lists frames to link to and layers to scroll to', () => {
    const { document, pageId, frame, inner, loose } = sampleDesign();
    expect(linkableFrames(document, pageId, loose.id)).toEqual([frame.id]);
    expect(linkableFrames(document, pageId, inner.id)).toEqual([]);
    expect(scrollTargets(document, inner.id)).toEqual([]);
    expect(scrollTargets(document, frame.id)).toEqual([inner.id]);
  });

  it('accepts web and mail links only', () => {
    expect(isValidLinkUrl('https://example.com')).toBe(true);
    expect(isValidLinkUrl('mailto:me@example.com')).toBe(true);
    expect(isValidLinkUrl('https://')).toBe(false);
    expect(isValidLinkUrl('javascript:alert(1)')).toBe(false);
    expect(isValidLinkUrl('example.com')).toBe(false);
  });
});
