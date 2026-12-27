// Exporting the selected layers: each layer's export settings (or one PNG at 1x) become
// files saved through the platform adapter, and Copy as SVG puts SVG text on the
// clipboard. File names are the layer name plus the setting's ending. The PDF writer
// loads only when a PDF is exported.
import type { DxhDocument } from '../../document/documentModel';
import type { DxhNode, ExportFormat, ExportSetting } from '../../document/nodes/nodeTypes';
import { exportSvg } from '../../io/export/svgExport';
import { getPlatform } from '../../platform/getPlatform';
import { exportRaster } from '../../render/exportRaster';
import { getProblemReporter, showProblemToast, showSuccessToast } from '../../ui/feedback/problems';
import { messages } from '../../ui/messages';
import { useEditorStore } from '../editorStore';
import { currentDocument } from '../tools/editorContext';

export const DEFAULT_EXPORT: ExportSetting = { format: 'png', scale: 1, suffix: '' };

const MIME_TYPES: Readonly<Record<ExportFormat, string>> = {
  png: 'image/png',
  jpg: 'image/jpeg',
  svg: 'image/svg+xml',
  pdf: 'application/pdf',
};
/** Characters that file systems refuse in names. */
const UNSAFE_NAME = /[\\/:*?"<>|]+/g;

export interface ExportOptions {
  readonly outlineText: boolean;
}

export function exportFileName(node: DxhNode, setting: ExportSetting): string {
  const base = `${node.name}${setting.suffix}`.replace(UNSAFE_NAME, '-').trim() || 'export';
  return `${base}.${setting.format}`;
}

async function renderFile(
  document: DxhDocument,
  node: DxhNode,
  setting: ExportSetting,
  options: ExportOptions,
): Promise<Blob | null> {
  const type = MIME_TYPES[setting.format];
  if (setting.format === 'svg') {
    const text = await exportSvg(document, node.id, options);
    return text === null ? null : new Blob([text], { type });
  }
  const bytes =
    setting.format === 'pdf'
      ? await (await import('../../io/export/pdfExport')).exportPdf(document, node.id)
      : await exportRaster(document, node.id, setting.scale, setting.format);
  return bytes ? new Blob([bytes.slice()], { type }) : null;
}

async function saveOne(
  document: DxhDocument,
  node: DxhNode,
  setting: ExportSetting,
  options: ExportOptions,
) {
  const blob = await renderFile(document, node, setting, options);
  if (!blob) throw new Error(`Nothing to export for ${node.name}`);
  const name = exportFileName(node, setting);
  return getPlatform().files.saveBinaryFileAs(blob, {
    suggestedName: name,
    description: messages.exchange.fileDescriptions[setting.format],
    extensions: [`.${setting.format}`],
    mimeType: MIME_TYPES[setting.format],
  });
}

/** Saves every export setting of every selected layer. Returns the number of files saved. */
export async function exportSelection(options: ExportOptions): Promise<number> {
  const document = currentDocument();
  const nodes = useEditorStore.getState().selectedIds.flatMap((id) => document.nodes[id] ?? []);
  let saved = 0;
  try {
    for (const node of nodes) {
      const settings = node.exportSettings?.length ? node.exportSettings : [DEFAULT_EXPORT];
      for (const setting of settings) {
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
