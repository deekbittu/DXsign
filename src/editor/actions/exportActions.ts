// Exporting the selected layers: each layer's export settings (or one PNG at 1x) become
// files saved through the platform adapter, and Copy as SVG puts SVG text on the
// clipboard. The files themselves are made in io/export/renderExport.
import type { DxhDocument } from '../../document/documentModel';
import type { DxhNode, ExportSetting } from '../../document/nodes/nodeTypes';
import {
  EXPORT_MIME_TYPES,
  exportFileName,
  exportSettingsOf,
  renderExportFile,
  type ExportOptions,
} from '../../io/export/renderExport';
import { exportSvg } from '../../io/export/svgExport';
import { getPlatform } from '../../platform/getPlatform';
import { getProblemReporter, showProblemToast, showSuccessToast } from '../../ui/feedback/problems';
import { messages } from '../../ui/messages';
import { useEditorStore } from '../editorStore';
import { currentDocument } from '../tools/editorContext';

export { DEFAULT_EXPORT, exportFileName, type ExportOptions } from '../../io/export/renderExport';

async function saveOne(
  document: DxhDocument,
  node: DxhNode,
  setting: ExportSetting,
  options: ExportOptions,
) {
  const bytes = await renderExportFile(document, node, setting, options);
  if (!bytes) throw new Error(`Nothing to export for ${node.name}`);
  const blob = new Blob([bytes.slice()], { type: EXPORT_MIME_TYPES[setting.format] });
  const name = exportFileName(node, setting);
  return getPlatform().files.saveBinaryFileAs(blob, {
    suggestedName: name,
    description: messages.exchange.fileDescriptions[setting.format],
    extensions: [`.${setting.format}`],
    mimeType: EXPORT_MIME_TYPES[setting.format],
  });
}

/** Saves every export setting of every selected layer. Returns the number of files saved. */
export async function exportSelection(options: ExportOptions): Promise<number> {
  const document = currentDocument();
  const nodes = useEditorStore.getState().selectedIds.flatMap((id) => document.nodes[id] ?? []);
  let saved = 0;
  try {
    for (const node of nodes) {
      for (const setting of exportSettingsOf(node)) {
        const location = await saveOne(document, node, setting, options);
        if (!location) return saved;
        saved += 1;
      }
    }
    if (saved > 0) showSuccessToast(messages.exchange.exported(saved));
  } catch (error) {
    showProblemToast(getProblemReporter().report('exportFailed', error, 'Export'));
  }
  return saved;
}

/** Puts the first selected layer on the clipboard as SVG text (editable text). */
export async function copySelectionAsSvg(): Promise<void> {
  const [id] = useEditorStore.getState().selectedIds;
  if (!id) return;
  try {
    const text = await exportSvg(currentDocument(), id, { outlineText: false });
    if (text === null) throw new Error('Nothing to copy');
    await getPlatform().clipboard.writeText(text);
    showSuccessToast(messages.exchange.copiedSvg);
  } catch (error) {
    showProblemToast(getProblemReporter().report('exportFailed', error, 'Copy as SVG'));
  }
}
