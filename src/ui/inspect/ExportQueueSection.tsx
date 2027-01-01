// The export queue in the Inspect panel: add the selected layers, see what each queued
// layer exports (from its export settings), remove layers, and export the whole queue as
// one zip. The queue is kept on this computer for each document.
import { ActionButton, Button, Flex, Text } from '@adobe/react-spectrum';
import Add from '@spectrum-icons/workflow/Add';
import Close from '@spectrum-icons/workflow/Close';
import { useEffect, useMemo } from 'react';
import { selectDocument, useDocumentStore } from '../../document/documentStore';
import type { ExportSetting } from '../../document/nodes/nodeTypes';
import { useEditorStore } from '../../editor/editorStore';
import { exportSettingsOf } from '../../io/export/renderExport';
import { addSelectionToQueue, exportQueueAsZip } from '../../inspect/exportQueue/queueActions';
import {
  clearQueue,
  loadQueue,
  removeFromQueue,
  useExportQueueStore,
} from '../../inspect/exportQueue/queueStore';
import { queuedFiles } from '../../inspect/exportQueue/zipExport';
import { messages } from '../messages';
import { PropertySection } from '../properties/fields';

const text = messages.inspect.queue;
const formats = messages.exchange;

function describeSetting(setting: ExportSetting): string {
  const name = formats.formats[setting.format];
  const raster = setting.format === 'png' || setting.format === 'jpg';
  const scales: Readonly<Record<string, string>> = formats.scales;
  return raster ? `${name} ${scales[String(setting.scale)] ?? `${String(setting.scale)}x`}` : name;
}

function QueueList() {
  const document = useDocumentStore(selectDocument);
  const ids = useExportQueueStore((state) => state.ids);
  const nodes = ids.flatMap((id) => document.nodes[id] ?? []);
  if (nodes.length === 0) {
    return (
      <div className="dxh-queue-empty">
        <p>{messages.emptyStates.exportQueue.title}</p>
        <p>{messages.emptyStates.exportQueue.hint}</p>
      </div>
    );
  }
  return (
    <ul className="dxh-queue-list" aria-label={text.listLabel}>
      {nodes.map((node) => (
        <li key={node.id} className="dxh-queue-item">
          <span className="dxh-queue-name">
            <span>{node.name}</span>
            <span className="dxh-queue-files">
              {text.settings(exportSettingsOf(node).map(describeSetting).join(', '))}
            </span>
          </span>
          <ActionButton
            isQuiet
            aria-label={text.remove(node.name)}
            onPress={() => {
              removeFromQueue(node.id);
            }}
          >
            <Close />
          </ActionButton>
        </li>
      ))}
    </ul>
  );
}

function AddButton() {
  const selectedIds = useEditorStore((state) => state.selectedIds);
  const ids = useExportQueueStore((state) => state.ids);
  const waiting = selectedIds.filter((id) => !ids.includes(id));
  if (selectedIds.length === 0) return null;
  return (
    <ActionButton isDisabled={waiting.length === 0} onPress={addSelectionToQueue}>
      <Add />
      <Text>{text.add(selectedIds.length)}</Text>
    </ActionButton>
  );
}

function ExportButtons() {
  const document = useDocumentStore(selectDocument);
  const ids = useExportQueueStore((state) => state.ids);
  const exporting = useExportQueueStore((state) => state.exporting);
  const count = useMemo(() => queuedFiles(document, ids).length, [document, ids]);
  if (count === 0) return null;
  return (
    <Flex gap="size-100" wrap>
      <Button
        variant="accent"
        isDisabled={exporting}
        onPress={() => {
          void exportQueueAsZip();
        }}
      >
        {exporting ? text.exporting : text.exportZip(count)}
      </Button>
      <Button variant="secondary" isDisabled={exporting} onPress={clearQueue}>
        {text.clear}
      </Button>
    </Flex>
  );
}

export function ExportQueueSection() {
  const documentId = useDocumentStore((state) => selectDocument(state).id);
  useEffect(() => {
    void loadQueue(documentId);
  }, [documentId]);
  return (
    <PropertySection title={text.heading}>
      <AddButton />
      <QueueList />
      <ExportButtons />
    </PropertySection>
  );
}
