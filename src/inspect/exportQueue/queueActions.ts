// What the export queue's buttons do: add the selected layers, and export the whole queue
// as one zip saved where the person picks (File System Access API, or a download).
import { useEditorStore } from '../../editor/editorStore';
import { currentDocument } from '../../editor/tools/editorContext';
import { getPlatform } from '../../platform/getPlatform';
import { getProblemReporter, showProblemToast, showSuccessToast } from '../../ui/feedback/problems';
import { messages } from '../../ui/messages';
import { addToQueue, useExportQueueStore } from './queueStore';
import { buildQueueZip, queuedFiles } from './zipExport';

const ZIP_TYPE = 'application/zip';
const text = messages.inspect.queue;

export function addSelectionToQueue(): void {
  const added = addToQueue(useEditorStore.getState().selectedIds);
  if (added > 0) showSuccessToast(text.added(added));
}

/** Exports every queued layer in one zip. Returns the number of files, 0 if cancelled or failed. */
export async function exportQueueAsZip(): Promise<number> {
  const store = useExportQueueStore.getState();
  const document = currentDocument();
  const files = queuedFiles(document, store.ids);
  if (files.length === 0 || store.exporting) return 0;
  store.setExporting(true);
  try {
    const zip = await buildQueueZip(document, files, { outlineText: false });
    const location = await getPlatform().files.saveBinaryFileAs(
      new Blob([zip.slice()], { type: ZIP_TYPE }),
      {
        suggestedName: text.zipName(document.name),
        description: text.zipDescription,
        extensions: ['.zip'],
        mimeType: ZIP_TYPE,
      },
    );
    if (!location) return 0;
    showSuccessToast(text.exported(files.length));
    return files.length;
  } catch (error) {
    showProblemToast(getProblemReporter().report('exportFailed', error, 'Export queue'));
    return 0;
  } finally {
    useExportQueueStore.getState().setExporting(false);
  }
}
