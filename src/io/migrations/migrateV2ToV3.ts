// Version 2 to 3: every layer gained a blend mode, strokes and effects (shadows and blurs).
// Version 2 layers had none of these, so they get the defaults and look exactly the same.
import type { Migration } from './migrations';

type LooseNode = Record<string, unknown>;

function upgradeNode(node: LooseNode): LooseNode {
  return { ...node, blendMode: 'normal', strokes: [], effects: [] };
}

export const migrateV2ToV3: Migration = (document) => {
  const nodes = (document.nodes ?? {}) as Record<string, LooseNode>;
  const upgraded: Record<string, LooseNode> = {};
  for (const [key, node] of Object.entries(nodes)) upgraded[key] = upgradeNode(node);
  return { ...document, nodes: upgraded };
};
