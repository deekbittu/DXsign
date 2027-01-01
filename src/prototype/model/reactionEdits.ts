// Pure changes to one prototype link, used by the Prototype panel. Switching a trigger or
// action type fills in sensible values (a delay, a key, a destination) so the link is
// always complete and valid in the file.
import type { DxhDocument } from '../../document/documentModel';
import type { NodeId } from '../../document/nodes/nodeTypes';
import { childIdsOf, isAncestor, subtreeIds } from '../../document/nodes/nodeTree';
import type { Action, ActionType, Reaction, Trigger, TriggerType } from './reactionTypes';
import { actionTarget } from './reactionCleanup';

export const DEFAULT_DELAY_MS = 800;
export const DEFAULT_KEY = 'ArrowRight';
export const DEFAULT_URL = 'https://';

export function triggerOfType(type: TriggerType, current: Trigger): Trigger {
  if (type === current.type) return current;
  if (type === 'delay') return { type, delayMs: DEFAULT_DELAY_MS };
  if (type === 'key') return { type, key: DEFAULT_KEY };
  return { type };
}

/** Top-level frames a layer can link to: every one except the frame it sits in. */
export function linkableFrames(document: DxhDocument, pageId: string, fromId: NodeId): NodeId[] {
  const source = document.nodes[fromId];
  return childIdsOf(document, pageId).filter((id) => {
    if (document.nodes[id]?.type !== 'frame' || id === fromId) return false;
    return !(source && isAncestor(document, id, source));
  });
}

/** The top-level frame that holds a layer (or the layer itself, if it is one). */
export function screenOf(document: DxhDocument, id: NodeId): NodeId | null {
  let node = document.nodes[id];
  while (node && document.nodes[node.parentId]) node = document.nodes[node.parentId];
  return node?.type === 'frame' ? node.id : null;
}

/** Layers a "scroll to" link can go to: those on the same screen as the source. */
export function scrollTargets(document: DxhDocument, fromId: NodeId): NodeId[] {
  const screen = screenOf(document, fromId);
  if (!screen) return [];
  return subtreeIds(document, screen).filter((id) => id !== fromId && id !== screen);
}

interface ActionContext {
  readonly document: DxhDocument;
  readonly pageId: string;
  readonly fromId: NodeId;
}

function destinationFor(type: ActionType, current: Action, context: ActionContext) {
  const { document, pageId, fromId } = context;
  const options =
    type === 'scroll-to'
      ? scrollTargets(document, fromId)
      : linkableFrames(document, pageId, fromId);
  const previous = actionTarget(current);
  return previous !== null && options.includes(previous) ? previous : (options[0] ?? null);
}

/** The action switched to `type`, or null when there is nothing for it to point at. */
export function actionOfType(
  type: ActionType,
  current: Action,
  context: ActionContext,
): Action | null {
  if (type === current.type) return current;
  if (type === 'back' || type === 'close-overlay') return { type };
  if (type === 'open-url') return { type, url: DEFAULT_URL };
  const destinationId = destinationFor(type, current, context);
  return destinationId === null ? null : { type, destinationId };
}

export function withTrigger(reaction: Reaction, trigger: Trigger): Reaction {
  return { ...reaction, trigger };
}

export function withAction(reaction: Reaction, action: Action): Reaction {
  return { ...reaction, action };
}

/** Accepts web and mail links only, so a prototype never opens something unexpected. */
export function isValidLinkUrl(url: string): boolean {
  try {
    const parsed = new URL(url);
    return ['http:', 'https:', 'mailto:'].includes(parsed.protocol) && url !== DEFAULT_URL;
  } catch {
    return false;
  }
}
