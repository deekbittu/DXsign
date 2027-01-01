// One link in the Prototype panel: its summary in plain words with a remove button, then
// the "When" and "Then" fields and the animation. Every change is one undoable command.
import { ActionButton, Divider, Flex, Text } from '@adobe/react-spectrum';
import Remove from '@spectrum-icons/workflow/Remove';
import type { DxhDocument } from '../../document/documentModel';
import type { DxhNode } from '../../document/nodes/nodeTypes';
import { currentPageId, runCommand } from '../../editor/tools/editorContext';
import {
  removeReactionCommand,
  updateReactionCommand,
} from '../../prototype/model/reactionCommands';
import { withAction, withTrigger } from '../../prototype/model/reactionEdits';
import { reactionSummary } from '../../prototype/model/reactionText';
import type { Reaction } from '../../prototype/model/reactionTypes';
import { messages } from '../messages';
import { ActionFields } from './ActionFields';
import { TransitionFields } from './TransitionFields';
import { TriggerFields } from './TriggerFields';

interface ReactionEditorProps {
  readonly document: DxhDocument;
  readonly node: DxhNode;
  readonly reaction: Reaction;
}

function LinkHeader(props: { node: DxhNode; reaction: Reaction; summary: string }) {
  const { node, reaction, summary } = props;
  return (
    <Flex alignItems="center" justifyContent="space-between" gap="size-100">
      <Text>{summary}</Text>
      <ActionButton
        isQuiet
        aria-label={messages.prototype.removeLink(summary)}
        onPress={() => {
          runCommand(removeReactionCommand(node.id, reaction.id));
        }}
      >
        <Remove />
      </ActionButton>
    </Flex>
  );
}

export function ReactionEditor({ document, node, reaction }: ReactionEditorProps) {
  const summary = reactionSummary(document, reaction);
  const commit = (next: Reaction) => {
    runCommand(updateReactionCommand(node.id, next));
  };
  return (
    <Flex direction="column" gap="size-100">
      <LinkHeader node={node} reaction={reaction} summary={summary} />
      <TriggerFields
        trigger={reaction.trigger}
        onChange={(trigger) => {
          commit(withTrigger(reaction, trigger));
        }}
      />
      <ActionFields
        document={document}
        pageId={currentPageId()}
        fromId={node.id}
        action={reaction.action}
        onChange={(action) => {
          commit(withAction(reaction, action));
        }}
      />
      {reaction.action.type === 'open-url' ? null : (
        <TransitionFields
          transition={reaction.transition}
          onChange={(transition) => {
            commit({ ...reaction, transition });
          }}
        />
      )}
      <Divider size="S" marginTop="size-100" />
    </Flex>
  );
}
