// Runs after every edit, before layout: copies style and variable values into the layers
// that use them. A changed style, variable or mode updates every layer linked to it; a
// layer that is newly linked takes the value; and a layer whose linked field was changed
// by hand is unlinked from that style or variable, keeping the value it was given.
import type { DxhDocument } from '../documentModel';
import type { DxhNode, NodeId } from '../nodes/nodeTypes';
import { fitTextNode } from '../nodes/textFit';
import type { BindableField, DxhStyle, StyleType } from './libraryTypes';
import { fieldValue, modeFor, variableValue, withFieldValue } from './variableValues';

interface SyncContext {
  readonly before: DxhDocument;
  readonly after: DxhDocument;
  readonly edited: ReadonlySet<NodeId>;
  readonly modesChanged: boolean;
}

function sameValue(a: unknown, b: unknown): boolean {
  return a === b || JSON.stringify(a) === JSON.stringify(b);
}

/** The part of a layer a style sets, or null when the style doesn't apply to it. */
function styleValue(style: DxhStyle, node: DxhNode): Partial<DxhNode> | null {
  if (style.type === 'fill') return { fills: style.paints };
  if (style.type === 'effect') return { effects: style.effects };
  return node.type === 'text' ? style.text : null;
}

function differs(node: DxhNode, value: Partial<DxhNode>): boolean {
  const fields = node as unknown as Record<string, unknown>;
  return Object.entries(value).some(([key, wanted]) => !sameValue(fields[key], wanted));
}

function withoutLink(node: DxhNode, key: 'styleIds' | 'bindings', type: string): DxhNode {
  const links = { ...node[key] } as Record<string, string>;
  Reflect.deleteProperty(links, type);
  const next = { ...node, [key]: links };
  if (Object.keys(links).length === 0) Reflect.deleteProperty(next, key);
  return next;
}

function syncStyle(ctx: SyncContext, node: DxhNode, type: StyleType, styleId: string): DxhNode {
  const style = ctx.after.styles[styleId];
  if (!style) return withoutLink(node, 'styleIds', type);
  const value = styleValue(style, node);
  if (!value) return node;
  const old = ctx.before.nodes[node.id];
  const isNewLink = old?.styleIds?.[type] !== styleId;
  if (isNewLink || ctx.before.styles[styleId] !== style) {
    const next = { ...node, ...value } as DxhNode;
    return next.type === 'text' ? fitTextNode(next, value) : next;
  }
  if (ctx.edited.has(node.id) && differs(node, value)) return withoutLink(node, 'styleIds', type);
  return node;
}

function syncBinding(
  ctx: SyncContext,
  node: DxhNode,
  field: BindableField,
  variableId: string,
): DxhNode {
  const variable = ctx.after.variables.variables[variableId];
  if (!variable) return withoutLink(node, 'bindings', field);
  const value = variableValue(variable, modeFor(ctx.after, node));
  if (value === undefined) return node;
  const old = ctx.before.nodes[node.id];
  const isNewLink = old?.bindings?.[field] !== variableId;
  const variableChanged = ctx.before.variables.variables[variableId] !== variable;
  if (isNewLink || variableChanged || ctx.modesChanged) return withFieldValue(node, field, value);
  if (ctx.edited.has(node.id) && fieldValue(node, field) !== value) {
    return withoutLink(node, 'bindings', field);
  }
  return node;
}

function syncNode(ctx: SyncContext, node: DxhNode): DxhNode {
  let next = node;
  // Variables first: a newly linked variable then unlinks a style it disagrees with.
  for (const [field, variableId] of Object.entries(node.bindings ?? {})) {
    if (variableId) next = syncBinding(ctx, next, field as BindableField, variableId);
  }
  for (const [type, styleId] of Object.entries(node.styleIds ?? {})) {
    if (styleId) next = syncStyle(ctx, next, type as StyleType, styleId);
  }
  return next;
}

function modesChanged(before: DxhDocument, after: DxhDocument, ids: readonly NodeId[]): boolean {
  return ids.some((id) => {
    const node = after.nodes[id];
    const old = before.nodes[id];
    const mode = node?.type === 'frame' ? node.variableModeId : undefined;
    const oldMode = old?.type === 'frame' ? old.variableModeId : undefined;
    return (
      mode !== oldMode ||
      (node !== undefined && old !== undefined && node.parentId !== old.parentId)
    );
  });
}

/** The edited document with style and variable values brought up to date. */
export function syncLibrary(
  before: DxhDocument,
  after: DxhDocument,
  ids: readonly NodeId[],
): DxhDocument {
  const ctx: SyncContext = {
    before,
    after,
    edited: new Set(ids),
    modesChanged: modesChanged(before, after, ids),
  };
  const everything =
    before.styles !== after.styles || before.variables !== after.variables || ctx.modesChanged;
  const candidates = everything ? Object.keys(after.nodes) : ids;
  let nodes: Record<NodeId, DxhNode> | null = null;
  for (const id of candidates) {
    const node = after.nodes[id];
    if (!node || (!node.styleIds && !node.bindings)) continue;
    const next = syncNode(ctx, node);
    if (next === node) continue;
    nodes ??= { ...after.nodes };
    nodes[id] = next;
  }
  return nodes ? { ...after, nodes } : after;
}
