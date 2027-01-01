// Turns a screen's layers into plain HTML for the offline prototype, filled with sample
// data: lists repeat their row once per record, fields show the record's values, forms get
// real inputs and a submit button, and prototype links become data attributes that the
// prototype's small script follows. Vectors are inlined as SVG.
import type { DxhDocument } from '../../document/documentModel';
import type { DxhNode, NodeId, SampleRecord } from '../../document/nodes/nodeTypes';
import { isContainer } from '../../document/nodes/nodeTypes';
import type { DataModel, DataSpec } from '../reactExport/dataModel';
import { layerDeclarations, type CssRule } from '../reactExport/layerStyles';
import { stackRows } from '../reactExport/listLayout';
import { className, type NameRegistry } from '../reactExport/names';

export interface HtmlContext {
  readonly document: DxhDocument;
  readonly data: DataModel;
  readonly records: (spec: DataSpec) => readonly SampleRecord[];
  /** Element ID of each exported screen. */
  readonly screens: ReadonlyMap<NodeId, string>;
  /** Inline SVG of each vector-like layer. */
  readonly svgs: ReadonlyMap<NodeId, string>;
  readonly classes: NameRegistry;
  /** Class of each layer written so far; list rows reuse their first row's classes. */
  readonly classOf: Map<NodeId, string>;
  readonly rules: CssRule[];
}

interface Scope {
  readonly record: SampleRecord | null;
  readonly inForm: boolean;
}

const SHAPES_AS_SVG = new Set(['vector', 'polygon', 'star', 'line']);
const SUBMIT_NAME = /submit|send|save|sign ?up|log ?in|continue|button/i;

export function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function addRule(ctx: HtmlContext, node: DxhNode, parent: DxhNode | null): string {
  const known = ctx.classOf.get(node.id);
  if (known) return known;
  const name = ctx.classes.take(className(node.name, 'layer'));
  ctx.classOf.set(node.id, name);
  ctx.rules.push({ className: name, declarations: layerDeclarations(ctx.document, node, parent) });
  return name;
}

/** data-* attributes for the layer's click link, if any. */
function linkAttributes(ctx: HtmlContext, node: DxhNode): string {
  const action = node.reactions?.find((reaction) => reaction.trigger.type === 'click')?.action;
  if (!action) return '';
  if (
    action.type === 'navigate' ||
    action.type === 'open-overlay' ||
    action.type === 'swap-overlay'
  ) {
    const screen = ctx.screens.get(action.destinationId);
    return screen ? ` data-go="${screen}"` : '';
  }
  if (action.type === 'back' || action.type === 'close-overlay') return ' data-back';
  if (action.type === 'open-url') return ` data-url="${escapeHtml(action.url)}"`;
  return '';
}

function textHtml(ctx: HtmlContext, node: DxhNode, cls: string, scope: Scope): string {
  if (node.type !== 'text') return '';
  const field = ctx.data.fieldKeys.get(node.id);
  if (field && scope.inForm) {
    const label = escapeHtml(node.name);
    return `<input class="${cls}" name="${escapeHtml(field)}" aria-label="${label}" placeholder="${escapeHtml(node.characters)}">`;
  }
  const value = field && scope.record ? (scope.record[field] ?? '') : node.characters;
  return `<p class="${cls}"${linkAttributes(ctx, node)}>${escapeHtml(value)}</p>`;
}

function childrenOf(ctx: HtmlContext, node: DxhNode): DxhNode[] {
  if (!isContainer(node)) return [];
  return node.childIds.flatMap((id) => ctx.document.nodes[id] ?? []);
}

function listHtml(ctx: HtmlContext, list: DxhNode, spec: DataSpec, listRule: number): string[] {
  const templateId = ctx.data.templates.get(list.id);
  const template = templateId ? ctx.document.nodes[templateId] : undefined;
  const others = childrenOf(ctx, list).filter(
    (child) => child.id !== templateId && child.name !== template?.name,
  );
  const html = others.map((child) => layerHtml(ctx, child, list, { record: null, inForm: false }));
  if (!template) return html;
  const records = ctx.records(spec);
  const rowRule = ctx.rules.length;
  const rows = records.map((record) => layerHtml(ctx, template, list, { record, inForm: false }));
  stackRows(ctx.document, ctx.rules, list, template, { list: listRule, row: rowRule });
  return [...html, ...rows];
}

function containerTag(ctx: HtmlContext, node: DxhNode, scope: Scope): [string, string] {
  const spec = ctx.data.byNode.get(node.id);
  if (spec?.kind === 'form') return ['form', ` data-form="${escapeHtml(spec.label)}"`];
  if (scope.inForm && SUBMIT_NAME.test(node.name) && !isContainer(node)) {
    return ['button', ` type="submit" aria-label="${escapeHtml(node.name)}"`];
  }
  const link = linkAttributes(ctx, node);
  if (link && !isContainer(node))
    return ['button', ` type="button" aria-label="${escapeHtml(node.name)}"${link}`];
  return ['div', link ? ` role="button" tabindex="0"${link}` : ''];
}

/** HTML for a layer and everything inside it. */
export function layerHtml(
  ctx: HtmlContext,
  node: DxhNode,
  parent: DxhNode | null,
  scope: Scope,
): string {
  if (!node.visible) return '';
  const ruleIndex = ctx.rules.length;
  const cls = addRule(ctx, node, parent);
  if (node.type === 'text') return textHtml(ctx, node, cls, scope);
  if (SHAPES_AS_SVG.has(node.type)) {
    const svg = ctx.svgs.get(node.id) ?? '';
    return `<div class="${cls}" role="img" aria-label="${escapeHtml(node.name)}"${linkAttributes(ctx, node)}>${svg}</div>`;
  }
  const [tag, extra] = containerTag(ctx, node, scope);
  const spec = ctx.data.byNode.get(node.id);
  const inner: Scope = { record: scope.record, inForm: scope.inForm || spec?.kind === 'form' };
  const children =
    spec?.kind === 'list'
      ? listHtml(ctx, node, spec, ruleIndex)
      : childrenOf(ctx, node).map((child) => layerHtml(ctx, child, node, inner));
  return `<${tag} class="${cls}"${extra}>${children.join('')}</${tag}>`;
}

export function rootScope(): Scope {
  return { record: null, inForm: false };
}
