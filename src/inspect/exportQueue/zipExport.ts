// Builds the export queue's zip: every queued layer's export settings become files with
// unique names, packed with fflate. PNG, JPG and PDF are already compressed, so they are
// stored as they are; SVG text is compressed.
import { zipSync, type Zippable } from 'fflate';
import type { DxhDocument } from '../../document/documentModel';
import type { DxhNode, ExportSetting, NodeId } from '../../document/nodes/nodeTypes';
import {
  exportFileName,
  exportSettingsOf,
  renderExportFile,
  type ExportOptions,
} from '../../io/export/renderExport';

const STORED = 0;
const COMPRESSED = 6;

export interface QueuedFile {
  readonly node: DxhNode;
  readonly setting: ExportSetting;
  /** Unique within the zip. */
  readonly name: string;
}

/** "Card.png" twice becomes "Card.png" and "Card (2).png". */
function uniqueName(name: string, used: Set<string>): string {
  const dot = name.lastIndexOf('.');
  const base = name.slice(0, dot);
  const ending = name.slice(dot);
  let candidate = name;
  for (let copy = 2; used.has(candidate.toLowerCase()); copy += 1) {
    candidate = `${base} (${String(copy)})${ending}`;
  }
  used.add(candidate.toLowerCase());
  return candidate;
}

/** The files the queue makes, in queue order; layers no longer in the document are skipped. */
export function queuedFiles(document: DxhDocument, ids: readonly NodeId[]): QueuedFile[] {
  const used = new Set<string>();
  return ids.flatMap((id) => {
    const node = document.nodes[id];
    if (!node) return [];
    return exportSettingsOf(node).map((setting) => ({
      node,
      setting,
      name: uniqueName(exportFileName(node, setting), used),
    }));
  });
}

/** Renders every queued file and packs them into one zip. */
export async function buildQueueZip(
  document: DxhDocument,
  files: readonly QueuedFile[],
  options: ExportOptions,
): Promise<Uint8Array> {
  const entries: Zippable = {};
  for (const file of files) {
    const bytes = await renderExportFile(document, file.node, file.setting, options);
    if (!bytes) throw new Error(`Nothing to export for ${file.node.name}`);
    const level = file.setting.format === 'svg' ? COMPRESSED : STORED;
    entries[file.name] = [bytes, { level }];
  }
  return zipSync(entries);
}
