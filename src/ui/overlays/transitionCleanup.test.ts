// Tests that elements removed mid-transition get a transitioncancel event, so React Aria
// lets go of them, and that elements still on the page are left alone.
import { afterEach, describe, expect, it } from 'vitest';
import { installTransitionCleanup } from './transitionCleanup';

function transitionEvent(type: string, propertyName: string): Event {
  return Object.assign(new Event(type, { bubbles: true }), { propertyName });
}

function watchCancels(element: Element): string[] {
  const cancelled: string[] = [];
  element.addEventListener('transitioncancel', (event) => {
    if ('propertyName' in event) cancelled.push(String(event.propertyName));
  });
  return cancelled;
}

describe('installTransitionCleanup', () => {
  let stop: () => void = () => {
    // Replaced by each test.
  };
  afterEach(() => {
    stop();
    document.body.innerHTML = '';
  });

  it('cancels the transition of an element removed while animating', () => {
    stop = installTransitionCleanup(document);
    const overlay = document.body.appendChild(document.createElement('div'));
    const cancelled = watchCancels(overlay);
    overlay.dispatchEvent(transitionEvent('transitionrun', 'opacity'));
    overlay.remove();
    document.body.dispatchEvent(transitionEvent('transitionrun', 'transform'));
    expect(cancelled).toEqual(['opacity']);
  });

  it('leaves elements that are still on the page alone', () => {
    stop = installTransitionCleanup(document);
    const overlay = document.body.appendChild(document.createElement('div'));
    const cancelled = watchCancels(overlay);
    overlay.dispatchEvent(transitionEvent('transitionrun', 'opacity'));
    document.body.dispatchEvent(transitionEvent('transitionrun', 'transform'));
    expect(cancelled).toEqual([]);
  });

  it('forgets transitions that ended normally', () => {
    stop = installTransitionCleanup(document);
    const overlay = document.body.appendChild(document.createElement('div'));
    const cancelled = watchCancels(overlay);
    overlay.dispatchEvent(transitionEvent('transitionrun', 'opacity'));
    overlay.dispatchEvent(transitionEvent('transitionend', 'opacity'));
    overlay.remove();
    document.body.dispatchEvent(transitionEvent('transitionrun', 'transform'));
    expect(cancelled).toEqual([]);
  });
});
