// Copy, cut, paste and duplicate for the selection. Copies go to the system clipboard as
// text and are also kept here, so paste still works when the browser won't share the
// clipboard (it may ask the user first, or refuse). New IDs are made once, before the
// command runs, so redo recreates the very same layers.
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
import { currentDocument, currentPageId, runCommand } from '../tools/editorContext';

/** Duplicates appear this far right of and below the originals. */
export const DUPLICATE_OFFSET = 10;
const IN_PLACE = { x: 0, y: 0 };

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

async function readClipboard(): Promise<ClipboardData | null> {
  try {
    const fromSystem = parseClipboard(await getPlatform().clipboard.readText());
    if (fromSystem) return fromSystem;
    return systemClipboardFailed ? lastCopy : null;
  } catch {
    return lastCopy;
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
  return selected?.type === 'frame' && others.length === 0 ? selected.id : pageId;
}

function runPaste(data: ClipboardData, target: PasteTarget, label: string): void {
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

export async function pasteClipboard(): Promise<void> {
  const data = await readClipboard();
  if (!data || data.layers.length === 0) return;
  const parentId = pasteParent(currentDocument(), data);
  runPaste(data, { parentId, offset: IN_PLACE }, messages.commands.paste);
}

export function duplicateSelection(): void {
  const data = copyLayers(currentDocument(), selectedIds());
  if (!data) return;
  const offset = { x: DUPLICATE_OFFSET, y: DUPLICATE_OFFSET };
  runPaste(data, { parentId: data.sourceParentId, offset }, messages.commands.duplicate);
}
