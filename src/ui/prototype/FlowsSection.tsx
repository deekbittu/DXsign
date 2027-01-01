// Start flows of the current page: each with its name (editable) and the frame it starts
// at. The + button makes the selected top-level frame a start flow.
import { ActionButton, Flex, Text, TextField } from '@adobe/react-spectrum';
import Remove from '@spectrum-icons/workflow/Remove';
import { useState } from 'react';
import type { DxhDocument } from '../../document/documentModel';
import { currentPageId, runCommand } from '../../editor/tools/editorContext';
import {
  addFlowCommand,
  removeFlowCommand,
  renameFlowCommand,
} from '../../prototype/model/flowCommands';
import type { Flow } from '../../prototype/model/reactionTypes';
import { EmptyState } from '../empty/EmptyState';
import { LinkIllustration } from '../empty/illustrations';
import { messages } from '../messages';
import { PropertySection } from '../properties/fields';

const text = messages.prototype;

function FlowRow({ document, flow }: { document: DxhDocument; flow: Flow }) {
  const [name, setName] = useState(flow.name);
  const pageId = currentPageId();
  const commit = () => {
    const trimmed = name.trim();
    if (trimmed && trimmed !== flow.name) runCommand(renameFlowCommand(pageId, flow.id, trimmed));
    else setName(flow.name);
  };
  return (
    <Flex direction="column" gap="size-50">
      <Flex alignItems="end" gap="size-100">
        <TextField
          label={text.flowNameLabel}
          value={name}
          onChange={setName}
          onBlur={commit}
          onKeyDown={(event) => {
            if (event.key === 'Enter') commit();
            else event.continuePropagation();
          }}
          flex={1}
          minWidth={0}
        />
        <ActionButton
          isQuiet
          aria-label={text.removeFlow(flow.name)}
          onPress={() => {
            runCommand(removeFlowCommand(pageId, flow.id));
          }}
        >
          <Remove />
        </ActionButton>
      </Flex>
      <Text>{text.flowStart(document.nodes[flow.startFrameId]?.name ?? text.missingTarget)}</Text>
    </Flex>
  );
}

interface FlowsSectionProps {
  readonly document: DxhDocument;
  /** The selected top-level frame, which + makes a start flow; null hides +. */
  readonly frameId: string | null;
}

export function FlowsSection({ document, frameId }: FlowsSectionProps) {
  const pageId = currentPageId();
  const flows = document.pages.find((page) => page.id === pageId)?.flows ?? [];
  const onAdd = frameId
    ? () => {
        runCommand(addFlowCommand(pageId, frameId));
      }
    : undefined;
  return (
    <PropertySection title={text.flowsHeading} addLabel={text.addFlow} onAdd={onAdd}>
      {flows.length === 0 ? (
        <EmptyState
          illustration={<LinkIllustration />}
          title={text.flowsEmptyTitle}
          next={text.flowsEmptyHint}
        />
      ) : null}
      {flows.map((flow) => (
        <FlowRow key={`${flow.id}:${flow.name}`} document={document} flow={flow} />
      ))}
    </PropertySection>
  );
}
