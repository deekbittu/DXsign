// Lists without Auto Layout: their drawn rows sit at fixed places, but real data can have
// any number of rows, so exported lists stack their rows in a column (with the drawn gap)
// and grow with their data. Used by the React export and the HTML prototype.
import type { DxhDocument } from '../../document/documentModel';
import type { DxhNode } from '../../document/nodes/nodeTypes';
import { isContainer } from '../../document/nodes/nodeTypes';
import type { Declaration } from '../code/cssCode';
import type { CssRule } from './layerStyles';

const ABSOLUTE_PLACEMENT = new Set(['position', 'left', 'top']);

export interface RuleIndexes {
  readonly list: number;
  readonly row: number;
}

/** The space between the drawn copies of a list row, used as the gap between real rows. */
function rowGap(document: DxhDocument, list: DxhNode, template: DxhNode): number {
  const children = isContainer(list) ? list.childIds.flatMap((id) => document.nodes[id] ?? []) : [];
  const rows = children.filter((child) => child.name === template.name).sort((a, b) => a.y - b.y);
  const [first, second] = rows;
  return first && second ? Math.max(0, second.y - first.y - first.height) : 0;
}

/** Changes the list's and the row's rules (by index in `rules`) so rows stack in a column. */
export function stackRows(
  document: DxhDocument,
  rules: CssRule[],
  list: DxhNode,
  template: DxhNode,
  at: RuleIndexes,
): void {
  if (list.type === 'frame' && list.autoLayout) return;
  const listRule = rules[at.list];
  const rowRule = rules[at.row];
  if (!listRule || !rowRule) return;
  const gap = rowGap(document, list, template);
  // The list grows with its data, so its drawn height becomes the least it takes.
  const grown = listRule.declarations.flatMap(([property, value]): Declaration[] => {
    if (property === 'overflow') return [];
    return [[property === 'height' ? 'min-height' : property, value]];
  });
  const column: Declaration[] = [
    ['display', 'flex'],
    ['flex-direction', 'column'],
    ['gap', `${String(gap)}px`],
  ];
  rules[at.list] = { ...listRule, declarations: [...grown, ...column] };
  const kept = rowRule.declarations.filter(([property]) => !ABSOLUTE_PLACEMENT.has(property));
  rules[at.row] = {
    ...rowRule,
    declarations: [['position', 'relative'], ['flex-shrink', '0'], ...kept],
  };
}
