// Ready for dev marks: a frame placed directly on a page can be marked finished, so
// developers know to build it. Marking and unmarking are commands, so both can be undone.
import type { DxhDocument } from '../../document/documentModel';
import type { Command } from '../../document/commands/command';
import { editCommand } from '../../document/commands/editCommand';
import type { DxhNode, FrameNode, NodeId } from '../../document/nodes/nodeTypes';

/** True for frames that sit directly on a page, the only layers that can be marked. */
export function canMarkReady(document: DxhDocument, node: DxhNode): node is FrameNode {
  return node.type === 'frame' && document.pages.some((page) => page.id === node.parentId);
}

export function isReadyForDev(node: DxhNode | undefined): boolean {
  return node?.type === 'frame' && node.readyForDev !== undefined;
}

function withoutMark(frame: FrameNode): FrameNode {
  const { readyForDev, ...rest } = frame;
  return readyForDev === undefined ? frame : rest;
}

/**
 * Marks (or, with markedAt null, unmarks) the given frames. Layers that can't be marked
 * are left alone. The time is passed in so the command gives the same result every run.
 */
export function readyForDevCommand(
  label: string,
  ids: readonly NodeId[],
  markedAt: string | null,
): Command {
  return editCommand(label, (document) => {
    const nodes = { ...document.nodes };
    for (const id of ids) {
      const node = nodes[id];
      if (!node || !canMarkReady(document, node)) continue;
      nodes[id] = markedAt === null ? withoutMark(node) : { ...node, readyForDev: { markedAt } };
    }
    return { ...document, nodes };
  });
}

/** IDs of the page's frames that are marked ready for dev, in page order. */
export function readyFrameIds(document: DxhDocument, pageId: string): NodeId[] {
  const page = document.pages.find((candidate) => candidate.id === pageId);
  return (page?.childIds ?? []).filter((id) => isReadyForDev(document.nodes[id]));
}
