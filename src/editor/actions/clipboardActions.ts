// Copy, cut, paste and duplicate for the selection. Pasting SVG text or an image (from
// another app) imports it as layers. Copies go to the system clipboard as
// text and are also kept here, so paste still works when the browser won't share the
// clipboard (it may ask the user first, or refuse). New IDs are made once, before the
// command runs, so redo recreates the very same layers.
import { asPlainLayers } from '../../whiteboard/clipboard/boardClipboard';
import { wholeElementOf } from '../../whiteboard/model/textHolders';
import { createId } from '../../document/createId';
import type { DxhDocument } from '../../document/documentModel';
import { deleteNodesCommand } from '../../document/commands/deleteNodes';
import { editCommand } from '../../document/commands/editCommand';
import { fitGroupsFrom } from '../../document/nodes/groupFit';
import { pageIdOf } from '../../document/geometry/nodeTransform';
import { getPlatform } from '../../platform/getPlatform';
import { messages } from '../../ui/messages';
import {
  copyLayers,
  parseClipboard,
  pasteLayers,
  serializeClipboard,
  type ClipboardData,
  type PasteTarget,
} from '../clipboard/clipboardData';
import { useEditorStore } from '../editorStore';
import { importBytes, importSvgText } from './importActions';
import { currentDocument, currentPageId, runCommand } from '../tools/editorContext';

/** Duplicates appear this far right of and below the originals. */
export const DUPLICATE_OFFSET = 10;
const IN_PLACE = { x: 0, y: 0 };
const SVG_TEXT = /^\s*(?:<\?xml[^>]*>\s*)?(?:<!--[\s\S]*?-->\s*)*(?:<!DOCTYPE[^>]*>\s*)?<svg[\s>]/i;
const PASTED_IMAGE_NAME = 'Pasted image.png';

let lastCopy: ClipboardData | null = null;
let systemClipboardFailed = false;

function selectedIds() {
  return useEditorStore.getState().selectedIds;
}

export async function copySelection(): Promise<void> {
  const data = copyLayers(currentDocument(), selectedIds());
  if (!data) return;
  lastCopy = data;
  try {
    await getPlatform().clipboard.writeText(serializeClipboard(data));
    systemClipboardFailed = false;
  } catch {
    systemClipboardFailed = true;
  }
}

export async function cutSelection(): Promise<void> {
  const ids = selectedIds();
  if (ids.length === 0) return;
  await copySelection();
  runCommand(deleteNodesCommand(ids, messages.commands.cut));
  useEditorStore.getState().select([]);
}

/** The system clipboard's text, or null when the browser refused to share it. */
async function readSystemText(): Promise<string | null> {
  try {
    return await getPlatform().clipboard.readText();
  } catch {
    return null;
  }
}

function layersFrom(text: string | null): ClipboardData | null {
  const fromSystem = text === null ? null : parseClipboard(text);
  if (fromSystem) return fromSystem;
  return text === null || systemClipboardFailed ? lastCopy : null;
}

/** An image on the clipboard as file bytes, or null. */
async function readSystemImage(): Promise<Uint8Array | null> {
  try {
    const image = await getPlatform().clipboard.readImage();
    return image ? new Uint8Array(await image.arrayBuffer()) : null;
  } catch {
    return null;
  }
}

/** Next to the originals if their parent is on this page, else inside a selected frame. */
function pasteParent(document: DxhDocument, data: ClipboardData): string {
  const pageId = currentPageId();
  const source = document.nodes[data.sourceParentId];
  if (data.sourceParentId === pageId || (source && pageIdOf(document, source) === pageId)) {
    return data.sourceParentId;
  }
  const [only, ...others] = selectedIds();
  const selected = only ? document.nodes[only] : undefined;
  // Notes, shapes, stamps and tables are frames too, but nothing is pasted into them.
  const element = wholeElementOf(document, selected);
  return selected?.type === 'frame' && !element && others.length === 0 ? selected.id : pageId;
}

function runPaste(copied: ClipboardData, target: PasteTarget, label: string): void {
  const data = currentDocument().type === 'board' ? copied : asPlainLayers(copied);
  const count = data.layers.reduce((total, layer) => total + layer.nodes.length, 0);
  const newIds = Array.from({ length: count }, () => createId('node'));
  let pasted: string[] = [];
  runCommand(
    editCommand(label, (document) => {
      let next = 0;
      const result = pasteLayers(document, data, target, () => newIds[next++] ?? createId('node'));
      pasted = result.rootIds;
      return fitGroupsFrom(result.document, target.parentId);
    }),
  );
  useEditorStore.getState().select(pasted);
}

/** Pastes copied layers; otherwise SVG text or an image on the clipboard is imported. */
export async function pasteClipboard(): Promise<void> {
  const text = await readSystemText();
  const data = layersFrom(text);
  if (data && data.layers.length > 0) {
    const parentId = pasteParent(currentDocument(), data);
    runPaste(data, { parentId, offset: IN_PLACE }, messages.commands.paste);
    return;
  }
  if (text !== null && SVG_TEXT.test(text)) {
    await importSvgText(text);
    return;
  }
  const image = await readSystemImage();
  if (image) await importBytes(image, PASTED_IMAGE_NAME);
}

export function duplicateSelection(): void {
  const data = copyLayers(currentDocument(), selectedIds());
  if (!data) return;
  const offset = { x: DUPLICATE_OFFSET, y: DUPLICATE_OFFSET };
  runPaste(data, { parentId: data.sourceParentId, offset }, messages.commands.duplicate);
}
