// Turns one layer and one export setting into file bytes: SVG text, a PDF (the PDF writer
// loads only when a PDF is exported) or a PNG or JPG image. Used by the Export section and
// the export queue. File names are the layer name plus the setting's ending.
import type { DxhDocument } from '../../document/documentModel';
import type { DxhNode, ExportFormat, ExportSetting } from '../../document/nodes/nodeTypes';
import { exportRaster } from '../../render/exportRaster';
import { exportSvg } from './svgExport';

export const DEFAULT_EXPORT: ExportSetting = { format: 'png', scale: 1, suffix: '' };

export const EXPORT_MIME_TYPES: Readonly<Record<ExportFormat, string>> = {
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

export function safeFileName(name: string, fallback: string): string {
  return name.replace(UNSAFE_NAME, '-').trim() || fallback;
}

export function exportFileName(node: DxhNode, setting: ExportSetting): string {
  return `${safeFileName(`${node.name}${setting.suffix}`, 'export')}.${setting.format}`;
}

/** The layer's export settings, or one PNG at 1x when it has none. */
export function exportSettingsOf(node: DxhNode): readonly ExportSetting[] {
  return node.exportSettings?.length ? node.exportSettings : [DEFAULT_EXPORT];
}

/** The file's bytes, or null when the layer draws nothing. */
export async function renderExportFile(
  document: DxhDocument,
  node: DxhNode,
  setting: ExportSetting,
  options: ExportOptions,
): Promise<Uint8Array | null> {
  if (setting.format === 'svg') {
    const text = await exportSvg(document, node.id, options);
    return text === null ? null : new TextEncoder().encode(text);
  }
  if (setting.format === 'pdf') {
    return (await import('./pdfExport')).exportPdf(document, node.id);
  }
  return exportRaster(document, node.id, setting.scale, setting.format);
}
