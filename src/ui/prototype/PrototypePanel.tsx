// Right panel in Prototype mode: the selected layer's links, each in plain words with a
// button to remove it. With nothing linked yet it explains how to make a link.
import { ActionButton, Flex, Text, View } from '@adobe/react-spectrum';
import Remove from '@spectrum-icons/workflow/Remove';
import { selectDocument, useDocumentStore } from '../../document/documentStore';
import type { DxhNode } from '../../document/nodes/nodeTypes';
import { runCommand } from '../../editor/tools/editorContext';
import { removeReactionCommand } from '../../prototype/model/reactionCommands';
import { reactionSummary } from '../../prototype/model/reactionText';
import { EmptyState } from '../empty/EmptyState';
import { LinkIllustration } from '../empty/illustrations';
import { messages } from '../messages';
import { PropertySection } from '../properties/fields';
import { useSelectedNodes } from '../properties/selectionEdits';

const text = messages.prototype;

function LinksSection({ node }: { readonly node: DxhNode }) {
  const document = useDocumentStore(selectDocument);
  const reactions = node.reactions ?? [];
  if (reactions.length === 0) {
    return (
      <EmptyState
        illustration={<LinkIllustration />}
        title={text.layerEmptyTitle(node.name)}
        next={text.emptyHint}
      />
    );
  }
  return (
    <PropertySection title={text.linksHeading}>
      {reactions.map((reaction) => {
        const summary = reactionSummary(document, reaction);
        return (
          <Flex key={reaction.id} alignItems="center" justifyContent="space-between" gap="size-100">
            <Text>{summary}</Text>
            <ActionButton
              isQuiet
              aria-label={text.removeLink(summary)}
              onPress={() => {
                runCommand(removeReactionCommand(node.id, reaction.id));
              }}
            >
              <Remove />
            </ActionButton>
          </Flex>
        );
      })}
    </PropertySection>
  );
}

export function PrototypePanel() {
  const nodes = useSelectedNodes();
  const [only] = nodes;
  if (nodes.length === 1 && only) return <LinksSection node={only} />;
  return (
    <View>
      <EmptyState
        illustration={<LinkIllustration />}
        title={text.emptyTitle}
        next={text.emptyHint}
      />
    </View>
  );
}
