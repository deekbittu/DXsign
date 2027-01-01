// Turns what people do in the presentation into link actions. Click runs on release;
// hover and press run while the pointer is over or down on the layer, and what they
// showed is put back when it leaves or lets go; delays start when a frame appears; keys
// run the top-most frame's key link. A click on nothing highlights the clickable layers.
import type { DxhDocument } from '../../document/documentModel';
import type { Point } from '../../document/geometry/matrix';
import type { SceneIndex } from '../../render/scene/sceneIndex';
import type { Reaction } from '../model/reactionTypes';
import type { PlayerLayout } from './playerLayout';
import {
  clickableLayers,
  hitTestPlayer,
  reactionFor,
  reactionsIn,
  type FoundReaction,
} from './playerHitTest';
import { visibleFrames, type PlayerState } from './playerState';
import { usePlayerStore } from './playerStore';
import { scrollToLayer } from './scrolling';

/** How long the clickable layers stay highlighted. */
export const HINT_MS = 700;

export interface PlayerContext {
  /** The shown frames with scrolled content moved: what is drawn and hit. */
  readonly document: DxhDocument;
  /** The document as saved, for working out where "scroll to" goes. */
  readonly source: DxhDocument;
  readonly scene: SceneIndex;
  readonly layout: PlayerLayout;
}

/**
 * Runs a link: changes the view with its transition, scrolls to a layer, or opens a web
 * address in a new tab.
 */
export function runPlayerAction({ action, transition }: Reaction, document: DxhDocument): void {
  if (action.type === 'open-url') {
    window.open(action.url, '_blank', 'noopener,noreferrer');
    return;
  }
  if (action.type === 'scroll-to') {
    const target = scrollToLayer(document, action.destinationId);
    if (target) usePlayerStore.getState().setScroll(target.frameId, target.offset);
    return;
  }
  usePlayerStore.getState().run(action, transition);
}

function currentState(): PlayerState | null {
  return usePlayerStore.getState().session?.state ?? null;
}

/** The link of this kind on the layer under the point, or on one of its parents. */
export function findReaction(
  context: PlayerContext,
  point: Point,
  trigger: 'click' | 'hover' | 'press',
): FoundReaction | null {
  const hit = hitTestPlayer(context.document, context.scene, context.layout, point);
  return hit ? reactionFor(context.document, hit, trigger) : null;
}

let hintTimer: number | null = null;

function showHints(context: PlayerContext, state: PlayerState) {
  const store = usePlayerStore.getState();
  store.setHints(clickableLayers(context.document, visibleFrames(state)));
  if (hintTimer !== null) window.clearTimeout(hintTimer);
  hintTimer = window.setTimeout(() => {
    hintTimer = null;
    usePlayerStore.getState().setHints([]);
  }, HINT_MS);
}

/** A click: the link under the pointer, else closing an overlay, else the hints. */
export function handleClick(context: PlayerContext, point: Point): void {
  const state = currentState();
  if (!state) return;
  const found = findReaction(context, point, 'click');
  if (found) {
    runPlayerAction(found.reaction, context.source);
    return;
  }
  const hit = hitTestPlayer(context.document, context.scene, context.layout, point);
  const topOverlay = state.overlayIds.at(-1);
  const overlay = topOverlay ? context.document.nodes[topOverlay] : undefined;
  const closesOutside = overlay?.type === 'frame' && (overlay.overlay?.closeOnOutsideClick ?? true);
  if (topOverlay && hit?.frameId !== topOverlay && closesOutside) {
    usePlayerStore.getState().run({ type: 'close-overlay' });
    return;
  }
  showHints(context, state);
}

/**
 * Hover and press links: runs the link and returns a function that puts the earlier view
 * back, or null when there is no such link under the pointer.
 */
export function startWhile(
  context: PlayerContext,
  point: Point,
  trigger: 'hover' | 'press',
): { readonly found: FoundReaction; readonly end: () => void } | null {
  const before = currentState();
  const found = findReaction(context, point, trigger);
  if (!before || !found) return null;
  runPlayerAction(found.reaction, context.source);
  return {
    found,
    end: () => {
      usePlayerStore.getState().restore(before);
    },
  };
}

/** Runs the key link of the top-most frame for this key; true when one ran. */
export function handleKey(document: DxhDocument, key: string): boolean {
  const state = currentState();
  if (!state) return false;
  const found = reactionsIn(document, visibleFrames(state), 'key').find(
    ({ reaction }) => reaction.trigger.type === 'key' && reaction.trigger.key === key,
  );
  if (!found) return false;
  runPlayerAction(found.reaction, document);
  return true;
}

/** Starts the delay links of the frames on screen; returns a function that stops them. */
export function startDelays(document: DxhDocument, state: PlayerState): () => void {
  const timers = reactionsIn(document, visibleFrames(state), 'delay').map(({ reaction }) =>
    window.setTimeout(
      () => {
        runPlayerAction(reaction, document);
      },
      reaction.trigger.type === 'delay' ? reaction.trigger.delayMs : 0,
    ),
  );
  return () => {
    for (const timer of timers) window.clearTimeout(timer);
  };
}
