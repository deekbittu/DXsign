// Right panel in Prototype mode: the selected layer's links, each with its "When" and
// "Then" fields, plus overlay settings for links that open an overlay. The + button adds
// a link; with nothing linked yet the panel explains how to make one.
import { selectDocument, useDocumentStore } from '../../document/documentStore';
import type { DxhDocument } from '../../document/documentModel';
import type { DxhNode, FrameNode } from '../../document/nodes/nodeTypes';
import { runCommand } from '../../editor/tools/editorContext';
import { addReactionCommand } from '../../prototype/model/reactionCommands';
import { newBackReaction } from '../../prototype/model/reactionDefaults';
import { EmptyState } from '../empty/EmptyState';
import { LinkIllustration } from '../empty/illustrations';
import { messages } from '../messages';
import { PropertySection } from '../properties/fields';
import { useSelectedNodes } from '../properties/selectionEdits';
import { FlowsSection } from './FlowsSection';
import { OverlayFields } from './OverlayFields';
import { ReactionEditor } from './ReactionEditor';
import { ScrollFields } from './ScrollFields';

const text = messages.prototype;

/** Frames that the layer's links open as overlays, each listed once. */
function overlayFrames(document: DxhDocument, node: DxhNode): FrameNode[] {
  const frames = new Map<string, FrameNode>();
  for (const { action } of node.reactions ?? []) {
    if (action.type !== 'open-overlay' && action.type !== 'swap-overlay') continue;
    const frame = document.nodes[action.destinationId];
    if (frame?.type === 'frame') frames.set(frame.id, frame);
  }
  return [...frames.values()];
}

function LinksSection({ node }: { readonly node: DxhNode }) {
  const document = useDocumentStore(selectDocument);
  const reactions = node.reactions ?? [];
  return (
    <>
      <PropertySection
        title={text.linksHeading}
        addLabel={text.addLink}
        onAdd={() => {
          runCommand(addReactionCommand(node.id, newBackReaction()));
        }}
      >
        {reactions.length === 0 ? (
          <EmptyState
            illustration={<LinkIllustration />}
            title={text.layerEmptyTitle(node.name)}
            next={text.emptyHint}
          />
        ) : null}
        {reactions.map((reaction) => (
          <ReactionEditor key={reaction.id} document={document} node={node} reaction={reaction} />
        ))}
      </PropertySection>
      {overlayFrames(document, node).map((frame) => (
        <OverlayFields key={frame.id} frame={frame} />
      ))}
    </>
  );
}

export function PrototypePanel() {
  const document = useDocumentStore(selectDocument);
  const nodes = useSelectedNodes();
  const [only] = nodes;
  const single = nodes.length === 1 && only ? only : null;
  const isScreen = single?.type === 'frame' && !document.nodes[single.parentId];
  return (
    <>
      {single ? (
        <>
          <LinksSection node={single} />
          <ScrollFields document={document} node={single} />
        </>
      ) : (
        <EmptyState
          illustration={<LinkIllustration />}
          title={text.emptyTitle}
          next={text.emptyHint}
        />
      )}
      <FlowsSection document={document} frameId={isScreen ? single.id : null} />
    </>
  );
}
