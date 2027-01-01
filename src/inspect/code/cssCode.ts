// CSS for one layer: size, Auto Layout as flexbox, corner radius, fills as backgrounds,
// strokes as borders, shadows, blurs, opacity and, for text, the font settings. Values
// that come from a style or variable use a custom property with the value as fallback,
// such as var(--brand-primary, #0E9F9A), so the code works with or without the token.
import type { DxhDocument } from '../../document/documentModel';
import type { DxhNode, FrameNode, Paint, TextNode } from '../../document/nodes/nodeTypes';
import { hasCornerRadius } from '../../document/nodes/nodeTypes';
import {
  codeNumber,
  gradientAngle,
  kebabName,
  layerTokens,
  visibleBlur,
  visibleFills,
  visibleShadows,
  visibleStrokes,
  type LayerTokens,
} from './codeShared';
import { webLength, type WebUnit } from './units';
import { parseHex } from '../values/colorFormats';

export type Declaration = readonly [property: string, value: string];

const PERCENT = 100;
const ALIGN: Readonly<Record<string, string>> = {
  start: 'flex-start',
  center: 'center',
  end: 'flex-end',
  'space-between': 'space-between',
};

/** A color as CSS: hex when opaque, rgba() when not. */
export function cssColor(hex: string, opacity: number): string {
  if (opacity >= 1) return hex.toUpperCase();
  const { r, g, b } = parseHex(hex);
  return `rgba(${String(r)}, ${String(g)}, ${String(b)}, ${codeNumber(opacity)})`;
}

function tokenised(value: string, token: string | null): string {
  return token ? `var(--${kebabName(token)}, ${value})` : value;
}

function paintValue(paint: Paint, node: DxhNode): string {
  if (paint.type === 'solid') return cssColor(paint.color, paint.opacity);
  if (paint.type === 'image') return 'url("image.png")';
  const stops = paint.stops
    .map(
      (stop) =>
        `${cssColor(stop.color, stop.opacity * paint.opacity)} ${codeNumber(stop.position * PERCENT)}%`,
    )
    .join(', ');
  if (paint.type === 'radial') {
    const at = `${codeNumber(paint.from.x * PERCENT)}% ${codeNumber(paint.from.y * PERCENT)}%`;
    return `radial-gradient(circle at ${at}, ${stops})`;
  }
  return `linear-gradient(${String(gradientAngle(paint, node.width, node.height))}deg, ${stops})`;
}

function autoLayoutDeclarations(
  node: FrameNode,
  unit: WebUnit,
  tokens: LayerTokens,
): Declaration[] {
  const auto = node.autoLayout;
  if (!auto) return [];
  const { top, right, bottom, left } = auto.padding;
  const padding = [top, right, bottom, left].map((side) => webLength(side, unit)).join(' ');
  const declarations: Declaration[] = [
    ['display', 'flex'],
    ['flex-direction', auto.direction === 'horizontal' ? 'row' : 'column'],
    ['gap', tokenised(webLength(auto.gap, unit), tokens.gap)],
    ['padding', tokenised(padding, tokens.padding)],
    ['justify-content', ALIGN[auto.primaryAlign] ?? 'flex-start'],
    ['align-items', ALIGN[auto.counterAlign] ?? 'flex-start'],
  ];
  if (auto.wrap) declarations.push(['flex-wrap', 'wrap']);
  return declarations;
}

function textDeclarations(node: TextNode, unit: WebUnit, fill: string | null): Declaration[] {
  const declarations: Declaration[] = [];
  if (fill) declarations.push(['color', fill]);
  declarations.push(
    ['font-family', `'${node.fontFamily}', sans-serif`],
    ['font-size', webLength(node.fontSize, unit)],
    ['font-weight', String(node.fontWeight)],
  );
  if (node.italic) declarations.push(['font-style', 'italic']);
  declarations.push(
    ['line-height', node.lineHeight === null ? 'normal' : webLength(node.lineHeight, unit)],
    ['letter-spacing', webLength(node.letterSpacing, unit)],
    ['text-align', node.textAlign],
  );
  return declarations;
}

function paintDeclarations(node: DxhNode, tokens: LayerTokens): Declaration[] {
  const fills = visibleFills(node);
  if (fills.length === 0 || node.type === 'text') return [];
  const values = [...fills].reverse().map((paint) => paintValue(paint, node));
  const first = values[0] ?? '';
  const isSingleSolid = fills.length === 1 && fills[0]?.type === 'solid';
  if (isSingleSolid) return [['background', tokenised(first, tokens.fill)]];
  return [['background', values.join(', ')]];
}

function edgeDeclarations(node: DxhNode, unit: WebUnit, tokens: LayerTokens): Declaration[] {
  const declarations: Declaration[] = [];
  const [stroke] = visibleStrokes(node);
  if (stroke) {
    const color = tokenised(cssColor(stroke.color, stroke.opacity), tokens.stroke);
    declarations.push(['border', `${webLength(stroke.weight, unit)} solid ${color}`]);
  }
  const shadows = visibleShadows(node).map((shadow) => {
    const inset = shadow.type === 'inner-shadow' ? 'inset ' : '';
    const sizes = [shadow.x, shadow.y, shadow.blur, shadow.spread].map((size) =>
      webLength(size, unit),
    );
    return `${inset}${sizes.join(' ')} ${cssColor(shadow.color, shadow.opacity)}`;
  });
  if (shadows.length > 0) declarations.push(['box-shadow', shadows.join(', ')]);
  const layerBlur = visibleBlur(node, 'layer-blur');
  if (layerBlur !== null) declarations.push(['filter', `blur(${webLength(layerBlur, unit)})`]);
  const backgroundBlur = visibleBlur(node, 'background-blur');
  if (backgroundBlur !== null) {
    declarations.push(['backdrop-filter', `blur(${webLength(backgroundBlur, unit)})`]);
  }
  return declarations;
}

function boxDeclarations(node: DxhNode, unit: WebUnit, tokens: LayerTokens): Declaration[] {
  const declarations: Declaration[] = [
    ['width', webLength(node.width, unit)],
    ['height', webLength(node.height, unit)],
  ];
  if (node.type === 'ellipse') declarations.push(['border-radius', '50%']);
  else if (hasCornerRadius(node) && node.cornerRadius > 0) {
    declarations.push([
      'border-radius',
      tokenised(webLength(node.cornerRadius, unit), tokens.cornerRadius),
    ]);
  }
  if (node.rotation !== 0)
    declarations.push(['transform', `rotate(${codeNumber(node.rotation)}deg)`]);
  if (node.opacity < 1)
    declarations.push(['opacity', tokenised(codeNumber(node.opacity), tokens.opacity)]);
  if (node.blendMode !== 'normal') declarations.push(['mix-blend-mode', node.blendMode]);
  return declarations;
}

/** The declarations alone, in the order a developer reads them; Tailwind builds on these. */
export function cssDeclarations(
  document: DxhDocument,
  node: DxhNode,
  unit: WebUnit,
): Declaration[] {
  const tokens = layerTokens(document, node);
  const [textFill] = visibleFills(node);
  const textColor =
    node.type === 'text' && textFill?.type === 'solid'
      ? tokenised(cssColor(textFill.color, textFill.opacity), tokens.fill)
      : null;
  return [
    ...boxDeclarations(node, unit, tokens),
    ...(node.type === 'frame' ? autoLayoutDeclarations(node, unit, tokens) : []),
    ...paintDeclarations(node, tokens),
    ...edgeDeclarations(node, unit, tokens),
    ...(node.type === 'text' ? textDeclarations(node, unit, textColor) : []),
  ];
}

export function cssCode(document: DxhDocument, node: DxhNode, unit: WebUnit): string {
  const lines = cssDeclarations(document, node, unit).map(
    ([property, value]) => `${property}: ${value};`,
  );
  return [`/* ${node.name} */`, ...lines].join('\n');
}
