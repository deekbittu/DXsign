// Tailwind classes for one layer, built from the same declarations as the CSS so the two
// always agree. Values go in square brackets (w-[140px]); spaces become underscores, as
// Tailwind expects; anything without its own utility uses an arbitrary property.
import type { DxhDocument } from '../../document/documentModel';
import type { DxhNode } from '../../document/nodes/nodeTypes';
import { cssDeclarations, type Declaration } from './cssCode';
import type { WebUnit } from './units';

const PREFIXES: Readonly<Record<string, string>> = {
  width: 'w',
  height: 'h',
  gap: 'gap',
  padding: 'p',
  'border-radius': 'rounded',
  opacity: 'opacity',
  'font-size': 'text',
  'line-height': 'leading',
  'letter-spacing': 'tracking',
  'font-family': 'font',
  'font-weight': 'font',
  'box-shadow': 'shadow',
};

/** Properties whose values map to one named utility each. */
const KEYWORDS: Readonly<Record<string, Readonly<Record<string, string>>>> = {
  display: { flex: 'flex' },
  'flex-direction': { row: 'flex-row', column: 'flex-col' },
  'flex-wrap': { wrap: 'flex-wrap' },
  'justify-content': {
    'flex-start': 'justify-start',
    center: 'justify-center',
    'flex-end': 'justify-end',
    'space-between': 'justify-between',
  },
  'align-items': { 'flex-start': 'items-start', center: 'items-center', 'flex-end': 'items-end' },
  'font-style': { italic: 'italic' },
  'text-align': {
    left: 'text-left',
    center: 'text-center',
    right: 'text-right',
    justify: 'text-justify',
  },
};

function bracket(value: string): string {
  return `[${value.replace(/ /g, '_')}]`;
}

/** Colors need a type hint when they are var() or rgba(), so text- and bg- know it's a color. */
function colorClass(prefix: 'text' | 'bg', value: string): string {
  const isPlainHex = value.startsWith('#');
  return `${prefix}-${isPlainHex ? bracket(value) : bracket(`color:${value}`)}`;
}

function backgroundClass(value: string): string {
  if (value.includes('gradient(') || value.startsWith('url(')) return `bg-${bracket(value)}`;
  return colorClass('bg', value);
}

function toClass([property, value]: Declaration): string {
  const keyword = KEYWORDS[property]?.[value];
  if (keyword) return keyword;
  if (property === 'border-radius' && value === '50%') return 'rounded-full';
  if (property === 'mix-blend-mode') return `mix-blend-${value}`;
  if (property === 'color') return colorClass('text', value);
  if (property === 'background') return backgroundClass(value);
  const prefix = PREFIXES[property];
  if (prefix) return `${prefix}-${bracket(value)}`;
  return bracket(`${property}:${value}`);
}

export function tailwindClasses(document: DxhDocument, node: DxhNode, unit: WebUnit): string[] {
  return cssDeclarations(document, node, unit).map(toClass);
}

function escapeHtml(text: string): string {
  return text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

export function tailwindCode(document: DxhDocument, node: DxhNode, unit: WebUnit): string {
  const classes = tailwindClasses(document, node, unit).join(' ');
  return node.type === 'text'
    ? `<p class="${classes}">${escapeHtml(node.characters)}</p>`
    : `<div class="${classes}"></div>`;
}
