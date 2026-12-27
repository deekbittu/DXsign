// Variants: components side by side in a component set, each named with its property
// values, such as "Size=Large, State=Hover". These helpers read those names, list the
// values each property can take, and find the variant an instance should switch to.
import type { DxhDocument } from '../documentModel';
import type { FrameNode, NodeId } from '../nodes/nodeTypes';
import { isComponent } from './instanceTree';

export type VariantValues = Readonly<Record<string, string>>;

const PAIR_SEPARATOR = ',';
const VALUE_SEPARATOR = '=';
/** Property name given to components that had no "Name=Value" in their name. */
export const DEFAULT_VARIANT_PROPERTY = 'Variant';

/** "Size=Large, State=Hover" → { Size: "Large", State: "Hover" }. Empty if not a variant name. */
export function parseVariantName(name: string): VariantValues {
  const values: Record<string, string> = {};
  for (const pair of name.split(PAIR_SEPARATOR)) {
    const [key, value, extra] = pair.split(VALUE_SEPARATOR).map((part) => part.trim());
    if (key && value && extra === undefined) values[key] = value;
  }
  return values;
}

export function variantName(values: VariantValues): string {
  return Object.entries(values)
    .map(([key, value]) => `${key}${VALUE_SEPARATOR}${value}`)
    .join(`${PAIR_SEPARATOR} `);
}

/** The components of a set, in order. */
export function setVariants(document: DxhDocument, set: FrameNode): FrameNode[] {
  return set.childIds.flatMap((id) => {
    const node = document.nodes[id];
    return isComponent(node) ? [node] : [];
  });
}

/** The set a component belongs to, if any. */
export function componentSetOf(document: DxhDocument, componentId: NodeId): FrameNode | null {
  const component = document.nodes[componentId];
  const parent = component ? document.nodes[component.parentId] : undefined;
  return parent?.type === 'frame' && parent.componentSet ? parent : null;
}

/** Each property of a set with the values its variants use, in first-seen order. */
export function variantOptions(variants: readonly FrameNode[]): Record<string, string[]> {
  const options: Record<string, string[]> = {};
  for (const variant of variants) {
    for (const [key, value] of Object.entries(parseVariantName(variant.name))) {
      const list = (options[key] ??= []);
      if (!list.includes(value)) list.push(value);
    }
  }
  return options;
}

/** The variant with `key` set to `value` that keeps the most other values the same. */
export function findVariant(
  variants: readonly FrameNode[],
  current: VariantValues,
  key: string,
  value: string,
): FrameNode | undefined {
  let best: FrameNode | undefined;
  let bestScore = -1;
  for (const variant of variants) {
    const values = parseVariantName(variant.name);
    if (values[key] !== value) continue;
    const score = Object.entries(current).filter(([k, v]) => k !== key && values[k] === v).length;
    if (score > bestScore) [best, bestScore] = [variant, score];
  }
  return best;
}
