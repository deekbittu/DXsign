// Finds the names of the styles and variables a layer uses, so Inspect can show "Primary
// / 500" instead of only "#1A73E8". Deleted styles or variables give no name.
import type { DxhDocument } from '../../document/documentModel';
import type { BindableField, StyleType } from '../../document/library/libraryTypes';
import type { DxhNode } from '../../document/nodes/nodeTypes';

export function styleName(document: DxhDocument, node: DxhNode, type: StyleType): string | null {
  const id = node.styleIds?.[type];
  return id ? (document.styles[id]?.name ?? null) : null;
}

export function variableName(
  document: DxhDocument,
  node: DxhNode,
  field: BindableField,
): string | null {
  const id = node.bindings?.[field];
  return id ? (document.variables.variables[id]?.name ?? null) : null;
}
