// The Ready for dev section of the Inspect panel, for frames placed directly on a page:
// shows whether the frame is marked (and when) and marks or unmarks it. Both can be undone.
import { ActionButton, Text } from '@adobe/react-spectrum';
import CheckmarkCircle from '@spectrum-icons/workflow/CheckmarkCircle';
import { selectDocument, useDocumentStore } from '../../document/documentStore';
import type { DxhNode } from '../../document/nodes/nodeTypes';
import { runCommand } from '../../editor/tools/editorContext';
import { canMarkReady, readyForDevCommand } from '../../inspect/readyForDev/readyCommands';
import { showSuccessToast } from '../feedback/problems';
import { messages } from '../messages';
import { PropertySection } from '../properties/fields';

const text = messages.inspect.ready;

export function formatMarkedDate(iso: string): string {
  return new Intl.DateTimeFormat(undefined, { dateStyle: 'medium' }).format(new Date(iso));
}

function setReady(node: DxhNode, ready: boolean) {
  const label = ready ? messages.commands.markReady : messages.commands.unmarkReady;
  runCommand(readyForDevCommand(label, [node.id], ready ? new Date().toISOString() : null));
  showSuccessToast(ready ? text.marked : text.unmarked);
}

export function ReadyForDevSection({ node }: { readonly node: DxhNode }) {
  const document = useDocumentStore(selectDocument);
  const current = document.nodes[node.id];
  if (!current || !canMarkReady(document, current)) return null;
  const mark = current.readyForDev;
  return (
    <PropertySection title={text.heading}>
      <p className="dxh-ready-note">
        {mark ? text.markedOn(formatMarkedDate(mark.markedAt)) : text.notMarked}
      </p>
      <ActionButton
        onPress={() => {
          setReady(current, mark === undefined);
        }}
      >
        <CheckmarkCircle />
        <Text>{mark ? text.unmark : text.mark}</Text>
      </ActionButton>
    </PropertySection>
  );
}
