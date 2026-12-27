// Finds font families a design uses that this computer doesn't have, and replaces them.
import { editCommand } from '../document/commands/editCommand';
import type { DxhDocument } from '../document/documentModel';
import type { DxhNode, NodeId } from '../document/nodes/nodeTypes';
import { fitTextNode } from '../document/nodes/textFit';

/** Families used by text layers but missing from `available`, sorted. */
export function missingFamilies(document: DxhDocument, available: ReadonlySet<string>): string[] {
  const missing = new Set<string>();
  for (const node of Object.values(document.nodes)) {
    if (node.type === 'text' && !available.has(node.fontFamily)) missing.add(node.fontFamily);
  }
  return [...missing].sort((a, b) => a.localeCompare(b));
}

/** One undo step that switches every text layer in a missing family to its replacement. */
export function replaceFamiliesCommand(label: string, replacements: ReadonlyMap<string, string>) {
  return editCommand(label, (document) => {
    const nodes: Record<NodeId, DxhNode> = { ...document.nodes };
    for (const node of Object.values(document.nodes)) {
      const replacement = node.type === 'text' ? replacements.get(node.fontFamily) : undefined;
      if (node.type === 'text' && replacement)
        nodes[node.id] = fitTextNode({ ...node, fontFamily: replacement });
    }
    return { ...document, nodes };
  });
}
