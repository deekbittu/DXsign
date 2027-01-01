// Turns a layer tree into JSX for the exported project. Shapes and frames become divs
// with a class, text becomes paragraphs, vectors become SVG images, lists repeat their
// item template over data, forms become <form> with inputs, prototype links become click
// handlers, and instances of exported components use the component.
import type { DxhDocument } from '../../document/documentModel';
import type { DxhNode, NodeId } from '../../document/nodes/nodeTypes';
import { isContainer } from '../../document/nodes/nodeTypes';
import type { DataModel, DataSpec } from './dataModel';
import type { Declaration } from '../code/cssCode';
import { layerDeclarations, type CssRule } from './layerStyles';
import { jsString, jsxAttribute, jsxText, variableName, type NameRegistry } from './names';

export interface MarkupContext {
  readonly document: DxhDocument;
  readonly data: DataModel;
  /** Route of each exported screen. */
  readonly routes: ReadonlyMap<NodeId, string>;
  /** Component name of each exported component. */
  readonly components: ReadonlyMap<NodeId, string>;
  readonly classes: NameRegistry;
  readonly rules: CssRule[];
  readonly usedSpecs: Set<DataSpec>;
  readonly usedComponents: Set<string>;
  readonly flags: Set<'navigate'>;
  /** The component being written, whose own instances are drawn inline. */
  readonly currentComponent: NodeId | null;
}

interface Scope {
  /** Inside a list item, the variable holding the record. */
  readonly item: string | null;
  readonly inForm: boolean;
}

const SHAPES_AS_IMAGES = new Set(['vector', 'polygon', 'star', 'line']);
const SUBMIT_NAME = /submit|send|save|sign ?up|log ?in|continue|button/i;
const INDENT = '  ';
const PLACEMENT = new Set([
  'position',
  'left',
  'top',
  'flex',
  'flex-shrink',
  'align-self',
  'margin',
]);

function pad(depth: number): string {
  return INDENT.repeat(depth);
}

function addRule(ctx: MarkupContext, node: DxhNode, parent: DxhNode | null, only?: Set<string>) {
  const name = ctx.classes.take(variableName(node.name, 'layer'));
  const all = layerDeclarations(ctx.document, node, parent);
  const declarations = only ? all.filter(([property]) => only.has(property)) : all;
  ctx.rules.push({ className: name, declarations });
  return name;
}

function clickHandler(ctx: MarkupContext, node: DxhNode): string {
  const reaction = node.reactions?.find((candidate) => candidate.trigger.type === 'click');
  const action = reaction?.action;
  if (!action) return '';
  if (action.type === 'navigate') {
    const route = ctx.routes.get(action.destinationId);
    if (!route) return '';
    ctx.flags.add('navigate');
    return ` onClick={() => navigate(${jsString(route)})}`;
  }
  if (action.type === 'back') return ' onClick={() => window.history.back()}';
  if (action.type === 'open-url')
    return ` onClick={() => window.open(${jsString(action.url)}, '_blank')}`;
  return '';
}

interface Element {
  readonly cls: string;
  /** ` key={index}` for list rows, else empty. */
  readonly key: string;
  readonly depth: number;
}

function textElement(ctx: MarkupContext, node: DxhNode, scope: Scope, at: Element) {
  if (node.type !== 'text') return '';
  const field = ctx.data.fieldKeys.get(node.id);
  const start = pad(at.depth);
  if (field && scope.inForm) {
    const label = `${jsxAttribute('aria-label', node.name)} ${jsxAttribute('placeholder', node.characters)}`;
    return `${start}<input${at.key} className={styles.${at.cls}} ${jsxAttribute('name', field)} ${label} />`;
  }
  const content = field && scope.item ? `{${scope.item}.${field}}` : jsxText(node.characters);
  return `${start}<p${at.key} className={styles.${at.cls}}${clickHandler(ctx, node)}>${content}</p>`;
}

function childrenOf(ctx: MarkupContext, node: DxhNode): DxhNode[] {
  if (!isContainer(node)) return [];
  // Layers are stored back to front; HTML draws later elements on top, so order is kept.
  return node.childIds.flatMap((id) => ctx.document.nodes[id] ?? []);
}

const ABSOLUTE_PLACEMENT = new Set(['position', 'left', 'top']);

/** The space between the drawn copies of a list row, used as the gap between real rows. */
function rowGap(ctx: MarkupContext, list: DxhNode, template: DxhNode): number {
  const rows = childrenOf(ctx, list)
    .filter((child) => child.name === template.name)
    .sort((a, b) => a.y - b.y);
  const [first, second] = rows;
  return first && second ? Math.max(0, second.y - first.y - first.height) : 0;
}

/** Rows of a list without Auto Layout stack in a column instead of sitting on top of each other. */
function stackRows(ctx: MarkupContext, list: DxhNode, template: DxhNode, at: RuleIndexes) {
  if (list.type === 'frame' && list.autoLayout) return;
  const listRule = ctx.rules[at.list];
  const rowRule = ctx.rules[at.row];
  if (!listRule || !rowRule) return;
  const gap = rowGap(ctx, list, template);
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
  ctx.rules[at.list] = { ...listRule, declarations: [...grown, ...column] };
  const kept = rowRule.declarations.filter(([property]) => !ABSOLUTE_PLACEMENT.has(property));
  ctx.rules[at.row] = {
    ...rowRule,
    declarations: [['position', 'relative'], ['flex-shrink', '0'], ...kept],
  };
}

interface RuleIndexes {
  readonly list: number;
  readonly row: number;
}

function listChildren(
  ctx: MarkupContext,
  list: DxhNode,
  spec: DataSpec,
  depth: number,
  listRule: number,
): string[] {
  const templateId = ctx.data.templates.get(list.id);
  const template = templateId ? ctx.document.nodes[templateId] : undefined;
  ctx.usedSpecs.add(spec);
  const others = childrenOf(ctx, list).filter(
    (child) => child.id !== templateId && child.name !== template?.name,
  );
  const lines = others.map((child) =>
    renderLayer(ctx, child, list, { item: null, inForm: false }, depth),
  );
  if (!template) return lines;
  const item = `${spec.variable}Item`;
  const rowRule = ctx.rules.length;
  const row = renderLayer(ctx, template, list, { item, inForm: false }, depth + 1, 'index');
  stackRows(ctx, list, template, { list: listRule, row: rowRule });
  lines.push(`${pad(depth)}{${spec.variable}.map((${item}, index) => (`, row, `${pad(depth)}))}`);
  return lines;
}

function containerTag(
  ctx: MarkupContext,
  node: DxhNode,
  scope: Scope,
): { tag: string; extra: string } {
  const spec = ctx.data.byNode.get(node.id);
  if (spec?.kind === 'form') {
    ctx.usedSpecs.add(spec);
    return { tag: 'form', extra: ` onSubmit={on${spec.typeName}}` };
  }
  if (scope.inForm && SUBMIT_NAME.test(node.name) && !isContainer(node)) {
    return { tag: 'button', extra: ' type="submit"' };
  }
  const click = clickHandler(ctx, node);
  if (click && !isContainer(node))
    return {
      tag: 'button',
      extra: ` type="button" ${jsxAttribute('aria-label', node.name)}${click}`,
    };
  return { tag: 'div', extra: click ? ` role="button" tabIndex={0}${click}` : '' };
}

function instanceElement(
  ctx: MarkupContext,
  node: DxhNode,
  parent: DxhNode | null,
  at: Omit<Element, 'cls'>,
) {
  if (node.type !== 'frame' || !node.instance) return null;
  const { componentId, overrides } = node.instance;
  const name = ctx.components.get(componentId);
  const hasOverrides = Object.keys(overrides).length > 0;
  if (!name || hasOverrides || componentId === ctx.currentComponent) return null;
  ctx.usedComponents.add(name);
  const cls = addRule(ctx, node, parent, PLACEMENT);
  return `${pad(at.depth)}<${name}${at.key} className={styles.${cls}}${clickHandler(ctx, node)} />`;
}

/** JSX for a layer and everything inside it. `keyName` adds key={...} for list rows. */
export function renderLayer(
  ctx: MarkupContext,
  node: DxhNode,
  parent: DxhNode | null,
  scope: Scope,
  depth: number,
  keyName?: string,
): string {
  if (!node.visible) return '';
  const key = keyName ? ` key={${keyName}}` : '';
  const instance = instanceElement(ctx, node, parent, { key, depth });
  if (instance) return instance;
  const ruleIndex = ctx.rules.length;
  const cls = addRule(ctx, node, parent);
  if (node.type === 'text') return textElement(ctx, node, scope, { cls, key, depth });
  if (SHAPES_AS_IMAGES.has(node.type)) {
    return `${pad(depth)}<img${key} className={styles.${cls}} src="/assets/${node.id}.svg" alt=""${clickHandler(ctx, node)} />`;
  }
  const { tag, extra } = containerTag(ctx, node, scope);
  const spec = ctx.data.byNode.get(node.id);
  const inner: Scope = { item: scope.item, inForm: scope.inForm || spec?.kind === 'form' };
  const children =
    spec?.kind === 'list'
      ? listChildren(ctx, node, spec, depth + 1, ruleIndex)
      : childrenOf(ctx, node).map((child) => renderLayer(ctx, child, node, inner, depth + 1));
  const body = children.filter((line) => line !== '');
  if (body.length === 0) return `${pad(depth)}<${tag}${key} className={styles.${cls}}${extra} />`;
  return [
    `${pad(depth)}<${tag}${key} className={styles.${cls}}${extra}>`,
    ...body,
    `${pad(depth)}</${tag}>`,
  ].join('\n');
}

export function emptyScope(): Scope {
  return { item: null, inForm: false };
}
