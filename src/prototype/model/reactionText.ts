// Plain-language summaries of prototype links for the Prototype panel, such as
// "On click: Navigate to Checkout".
import type { DxhDocument } from '../../document/documentModel';
import { messages } from '../../ui/messages';
import type { Reaction } from './reactionTypes';
import { actionTarget } from './reactionCleanup';

export function reactionSummary(document: DxhDocument, reaction: Reaction): string {
  const text = messages.prototype;
  const trigger = text.triggers[reaction.trigger.type];
  const action = text.actions[reaction.action.type];
  const targetId = actionTarget(reaction.action);
  if (targetId !== null) {
    const name = document.nodes[targetId]?.name ?? text.missingTarget;
    return `${trigger}: ${action} ${name}`;
  }
  if (reaction.action.type === 'open-url') return `${trigger}: ${action} ${reaction.action.url}`;
  return `${trigger}: ${action}`;
}
