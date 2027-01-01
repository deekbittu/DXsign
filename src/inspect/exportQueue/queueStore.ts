// The export queue: layers waiting to be exported together as one zip. It belongs to
// this computer, not the file, so it is kept in the app's settings per document ID and
// never written into the .dxh.
import { create } from 'zustand';
import type { NodeId } from '../../document/nodes/nodeTypes';
import { getPlatform } from '../../platform/getPlatform';
import { getProblemReporter } from '../../ui/feedback/problems';

interface ExportQueueState {
  /** The document the queue belongs to; null until one is loaded. */
  readonly documentId: string | null;
  readonly ids: readonly NodeId[];
  readonly exporting: boolean;
  setExporting(exporting: boolean): void;
}

export const useExportQueueStore = create<ExportQueueState>()((set) => ({
  documentId: null,
  ids: [],
  exporting: false,
  setExporting: (exporting) => {
    set({ exporting });
  },
}));

export function queueSettingKey(documentId: string): string {
  return `exportQueue:${documentId}`;
}

function isIdList(value: unknown): value is NodeId[] {
  return Array.isArray(value) && value.every((item) => typeof item === 'string');
}

async function saveIds(documentId: string, ids: readonly NodeId[]): Promise<void> {
  try {
    await getPlatform().settings.write(queueSettingKey(documentId), ids);
  } catch (error) {
    getProblemReporter().report('settingsNotSaved', error, 'Export queue');
  }
}

function setIds(ids: readonly NodeId[]): void {
  const { documentId } = useExportQueueStore.getState();
  useExportQueueStore.setState({ ids });
  if (documentId !== null) void saveIds(documentId, ids);
}

/** Switches to the queue saved for this document (an empty one when there is none). */
export async function loadQueue(documentId: string): Promise<void> {
  if (useExportQueueStore.getState().documentId === documentId) return;
  useExportQueueStore.setState({ documentId, ids: [] });
  let saved: unknown;
  try {
    saved = await getPlatform().settings.read(queueSettingKey(documentId));
  } catch (error) {
    getProblemReporter().report('unexpected', error, 'Export queue');
  }
  if (useExportQueueStore.getState().documentId !== documentId) return;
  useExportQueueStore.setState({ ids: isIdList(saved) ? saved : [] });
}

/** Adds layers at the end of the queue; ones already queued stay where they are. Returns how many were added. */
export function addToQueue(ids: readonly NodeId[]): number {
  const current = useExportQueueStore.getState().ids;
  const added = ids.filter((id, index) => !current.includes(id) && ids.indexOf(id) === index);
  if (added.length > 0) setIds([...current, ...added]);
  return added.length;
}

export function removeFromQueue(id: NodeId): void {
  setIds(useExportQueueStore.getState().ids.filter((queued) => queued !== id));
}

export function clearQueue(): void {
  setIds([]);
}
