// Importing files as layers: PNG, JPG and WebP images, SVG and PDF, from the File menu,
// by dropping files on the canvas, or by pasting. The import is one undo step; the new
// layers are centered where the user is looking (or where they were dropped) and selected.
// SVG and PDF readers load only when needed, so they don't slow down starting the app.
import { addAssetCommand } from '../../document/commands/addAsset';
import { combineCommands } from '../../document/commands/combineCommands';
import { insertNodesCommand } from '../../document/commands/insertNodes';
import type { Point } from '../../document/geometry/matrix';
import { unionRects } from '../../document/geometry/rect';
import type { DxhNode } from '../../document/nodes/nodeTypes';
import { detectImageType } from '../../io/import/imageBytes';
import { importImage } from '../../io/import/imageImport';
import {
  baseName,
  detectImportKind,
  IMPORT_ROOT,
  MAX_IMPORT_BYTES,
  type ImportResult,
} from '../../io/import/importTypes';
import { getPlatform } from '../../platform/getPlatform';
import { getProblemReporter, showProblemToast, showSuccessToast } from '../../ui/feedback/problems';
import { messages } from '../../ui/messages';
import { screenToPage, viewportCenter } from '../camera/camera';
import { useEditorStore } from '../editorStore';
import { currentPageId, runCommand } from '../tools/editorContext';
import { useImportReportStore } from './importReportStore';

const HALF = 0.5;
export const IMPORT_PICKER = {
  description: messages.exchange.importPickerDescription,
  extensions: ['.png', '.jpg', '.jpeg', '.webp', '.svg', '.pdf'],
  mimeType: 'image/*',
} as const;

async function readFile(bytes: Uint8Array, fileName: string): Promise<ImportResult> {
  const name = baseName(fileName);
  const kind = detectImportKind(bytes, detectImageType(bytes));
  if (kind === 'image') return importImage(bytes, fileName);
  if (kind === 'svg') {
    const { importSvg } = await import('../../io/import/svgImport');
    return importSvg(new TextDecoder().decode(bytes), name);
  }
  if (kind === 'pdf') {
    const { importPdf } = await import('../../io/import/pdfImport');
    return importPdf(bytes, name);
  }
  throw new Error(`${fileName} is not a PNG, JPG, WebP, SVG or PDF file`);
}

/** Moves the imported layers onto the current page, centered on `at`. */
function placed(nodes: readonly DxhNode[], at: Point): DxhNode[] {
  const roots = nodes.filter((node) => node.parentId === IMPORT_ROOT);
  const box = unionRects(roots);
  if (!box) return [];
  const dx = Math.round(at.x - box.x - box.width * HALF);
  const dy = Math.round(at.y - box.y - box.height * HALF);
  const pageId = currentPageId();
  return nodes.map((node) =>
    node.parentId === IMPORT_ROOT
      ? { ...node, parentId: pageId, x: node.x + dx, y: node.y + dy }
      : node,
  );
}

function viewCenter(): Point {
  const { camera, viewport } = useEditorStore.getState();
  return screenToPage(camera, viewportCenter(viewport));
}

function addToDocument(result: ImportResult, at: Point): void {
  const nodes = placed(result.nodes, at);
  if (nodes.length === 0) return;
  const label = messages.commands.importFile(result.name);
  const assets = result.assets.map((asset) => addAssetCommand(label, asset));
  runCommand(combineCommands(label, [...assets, insertNodesCommand(label, nodes)]));
  useEditorStore
    .getState()
    .select(nodes.filter((node) => node.parentId === currentPageId()).map((node) => node.id));
  if (result.report.length > 0)
    useImportReportStore.getState().show({ name: result.name, items: result.report });
  else showSuccessToast(messages.exchange.imported(result.name));
}

/** Imports file bytes; `at` is a page point (the view center when left out). */
export async function importBytes(bytes: Uint8Array, fileName: string, at?: Point): Promise<void> {
  if (bytes.length > MAX_IMPORT_BYTES) {
    showProblemToast(getProblemReporter().report('importTooLarge', fileName, fileName));
    return;
  }
  try {
    addToDocument(await readFile(bytes, fileName), at ?? viewCenter());
  } catch (error) {
    showProblemToast(getProblemReporter().report('importUnreadable', error, fileName));
  }
}

export async function importFromPicker(): Promise<void> {
  const file = await getPlatform().files.openBinaryFile(IMPORT_PICKER);
  if (file) await importBytes(file.bytes, file.name);
}

/** Files dropped on the canvas, imported one after another around the drop point. */
export async function importDroppedFiles(files: readonly File[], at: Point): Promise<void> {
  for (const file of files) {
    await importBytes(new Uint8Array(await file.arrayBuffer()), file.name, at);
  }
}

/** Pasted SVG text, imported as layers. */
export async function importSvgText(text: string): Promise<void> {
  await importBytes(new TextEncoder().encode(text), 'Pasted SVG.svg');
}
