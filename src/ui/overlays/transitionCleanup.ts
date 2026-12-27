// Lets React Aria forget dialogs and menus that closed while they were still animating.
//
// React Aria keeps every element with a running CSS transition in a module-level map until
// the transition ends or is cancelled. When an overlay is removed mid-fade, Chrome does not
// always send either event, so the closed overlay stays in memory for the whole session.
// This tracks running transitions and, once an element has left the page, sends the
// `transitioncancel` event that React Aria listens for on that element.

const MAX_TRACKED_ELEMENTS = 200;

const running = new Map<Element, Set<string>>();

function cancelEvent(propertyName: string): Event {
  if (typeof TransitionEvent === 'function') {
    return new TransitionEvent('transitioncancel', { propertyName });
  }
  return Object.assign(new Event('transitioncancel'), { propertyName });
}

/** Cancels the tracked transitions of every element that is no longer on the page. */
export function releaseDetachedTransitions(): void {
  for (const [element, properties] of running) {
    if (element.isConnected) continue;
    running.delete(element);
    for (const propertyName of properties) element.dispatchEvent(cancelEvent(propertyName));
  }
}

function forgetOldest(): void {
  const oldest = running.keys().next();
  if (!oldest.done) running.delete(oldest.value);
}

function onTransitionRun(event: Event): void {
  const { target } = event;
  if (!(target instanceof Element) || !('propertyName' in event)) return;
  const properties = running.get(target) ?? new Set<string>();
  properties.add(String(event.propertyName));
  running.set(target, properties);
  if (running.size > MAX_TRACKED_ELEMENTS) forgetOldest();
  releaseDetachedTransitions();
}

function onTransitionStop(event: Event): void {
  const { target } = event;
  if (target instanceof Element && 'propertyName' in event) {
    const properties = running.get(target);
    properties?.delete(String(event.propertyName));
    if (properties?.size === 0) running.delete(target);
  }
  releaseDetachedTransitions();
}

/** Starts tracking transitions in the given document; returns a function that stops it. */
export function installTransitionCleanup(target: Document): () => void {
  const options = { capture: true };
  target.addEventListener('transitionrun', onTransitionRun, options);
  target.addEventListener('transitionend', onTransitionStop, options);
  target.addEventListener('transitioncancel', onTransitionStop, options);
  return () => {
    target.removeEventListener('transitionrun', onTransitionRun, options);
    target.removeEventListener('transitionend', onTransitionStop, options);
    target.removeEventListener('transitioncancel', onTransitionStop, options);
    running.clear();
  };
}
