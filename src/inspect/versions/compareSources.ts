// Turns the Compare view's choices into documents: the current design, a saved version
// (read from its .dxh text, upgraded if it is older) or another .dxh file. Also lists the
// frames that can be compared.
import type { DxhDocument } from '../../document/documentModel';
import type { NodeId } from '../../document/nodes/nodeTypes';
import { readDxh } from '../../io/readDxh';
import type { SavedVersion } from '../../platform/platformAdapter';
import { CURRENT_SOURCE, FILE_SOURCE, type CompareSourceKey, type OtherFile } from './compareStore';

const versionDocuments = new WeakMap<SavedVersion, DxhDocument | null>();

/** A saved version's document; null if its text no longer reads as a .dxh file. */
export function versionDocument(version: SavedVersion): DxhDocument | null {
  const cached = versionDocuments.get(version);
  if (cached !== undefined) return cached;
  const result = readDxh(version.text);
  const document = result.ok ? result.document : null;
  versionDocuments.set(version, document);
  return document;
}

export function sourceDocument(
  key: CompareSourceKey,
  current: DxhDocument,
  versions: readonly SavedVersion[],
  otherFile: OtherFile | null,
): DxhDocument | null {
  if (key === CURRENT_SOURCE) return current;
  if (key === FILE_SOURCE) return otherFile?.document ?? null;
  const version = versions.find((candidate) => candidate.id === key);
  return version ? versionDocument(version) : null;
}

/** Frames placed directly on any page, in page order, as picker options. */
export function topLevelFrames(document: DxhDocument): Record<NodeId, string> {
  const frames: Record<NodeId, string> = {};
  for (const page of document.pages) {
    for (const id of page.childIds) {
      const node = document.nodes[id];
      if (node?.type === 'frame') frames[id] = node.name;
    }
  }
  return frames;
}
