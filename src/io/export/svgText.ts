// Writes a text layer as editable SVG text: one <tspan> per laid-out line, placed where
// the canvas places it, in the layer's own box. Viewers without the font fall back to
// another one, so outlined text is offered for exact output.
import type { DxhAsset } from '../../document/documentModel';
import type { TextNode } from '../../document/nodes/nodeTypes';
import { layoutText } from '../../render/text/textLayout';
import { escapeXml, num, type SvgDefs } from './svgDefs';
import { fillValue } from './svgPaint';

const TEXT_ANCHOR = { left: 'start', center: 'middle', right: 'end', justify: 'start' } as const;
const ANCHOR_SHARE = { left: 0, center: 0.5, right: 1, justify: 0 } as const;

function lineSpans(node: TextNode): string | null {
  const layout = layoutText(node);
  if (!layout) return null;
  return layout.paragraph
    .getLineMetrics()
    .map((line) => {
      const text = node.characters.slice(line.startIndex, line.endExcludingWhitespaces);
      const x = line.left + line.width * ANCHOR_SHARE[node.textAlign];
      const y = line.baseline + layout.offsetY;
      return `<tspan x="${num(x)}" y="${num(y)}">${escapeXml(text)}</tspan>`;
    })
    .join('');
}

function fontAttributes(node: TextNode): string {
  const parts = [
    `font-family="${escapeXml(node.fontFamily)}"`,
    `font-size="${num(node.fontSize)}"`,
    `font-weight="${String(node.fontWeight)}"`,
    `text-anchor="${TEXT_ANCHOR[node.textAlign]}"`,
  ];
  if (node.italic) parts.push('font-style="italic"');
  if (node.letterSpacing !== 0) parts.push(`letter-spacing="${num(node.letterSpacing)}"`);
  return parts.join(' ');
}

/** The text's fills as <text> elements, or null before fonts are loaded. */
export function editableText(
  defs: SvgDefs,
  node: TextNode,
  assets: Readonly<Record<string, DxhAsset>>,
): string | null {
  const spans = lineSpans(node);
  if (spans === null) return null;
  const font = fontAttributes(node);
  return node.fills
    .filter((paint) => paint.visible)
    .map((paint) => {
      const fill = fillValue(defs, paint, node, assets);
      if (!fill) return '';
      const opacity = paint.opacity < 1 ? ` fill-opacity="${num(paint.opacity)}"` : '';
      return `<text ${font} fill="${fill}"${opacity} xml:space="preserve">${spans}</text>`;
    })
    .join('');
}
