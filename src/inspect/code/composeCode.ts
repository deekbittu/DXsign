// Jetpack Compose for one layer. Shapes become a Box with size, clip, background, border,
// shadow and alpha modifiers; text becomes Text with its font settings; an Auto Layout
// frame becomes a Column or Row. Sizes use dp, text sizes sp, the same numbers as the
// design. Values from styles and variables get the token's name in a comment.
import type { DxhDocument } from '../../document/documentModel';
import type { DxhNode, FrameNode, Paint, TextNode } from '../../document/nodes/nodeTypes';
import { hasCornerRadius } from '../../document/nodes/nodeTypes';
import {
  argbHex,
  codeNumber,
  layerTokens,
  visibleFills,
  visibleShadows,
  visibleStrokes,
} from './codeShared';

const INDENT = '    ';
const WEIGHTS: Readonly<Record<number, string>> = {
  100: 'Thin',
  200: 'ExtraLight',
  300: 'Light',
  400: 'Normal',
  500: 'Medium',
  600: 'SemiBold',
  700: 'Bold',
  800: 'ExtraBold',
  900: 'Black',
};
const TEXT_ALIGN: Readonly<Record<string, string>> = {
  left: 'Start',
  center: 'Center',
  right: 'End',
  justify: 'Justify',
};
const VERTICAL: Readonly<Record<string, string>> = {
  start: 'Top',
  center: 'CenterVertically',
  end: 'Bottom',
};
const HORIZONTAL: Readonly<Record<string, string>> = {
  start: 'Start',
  center: 'CenterHorizontally',
  end: 'End',
};

export function composeColor(hex: string, opacity: number): string {
  return `Color(0x${argbHex(hex, opacity)})`;
}

function note(token: string | null): string {
  return token ? ` // ${token}` : '';
}

function brush(paint: Paint): string {
  if (paint.type === 'solid') return composeColor(paint.color, paint.opacity);
  if (paint.type === 'image') return 'Color.Transparent /* image fill */';
  const colors = paint.stops.map((stop) => composeColor(stop.color, stop.opacity)).join(', ');
  return paint.type === 'radial'
    ? `Brush.radialGradient(listOf(${colors}))`
    : `Brush.linearGradient(listOf(${colors}))`;
}

function shape(node: DxhNode): string | null {
  if (node.type === 'ellipse') return 'CircleShape';
  if (hasCornerRadius(node) && node.cornerRadius > 0) {
    return `RoundedCornerShape(${codeNumber(node.cornerRadius)}.dp)`;
  }
  return null;
}

function modifiers(node: DxhNode, document: DxhDocument): string[] {
  const tokens = layerTokens(document, node);
  const nodeShape = shape(node);
  const lines = [
    `.size(width = ${codeNumber(node.width)}.dp, height = ${codeNumber(node.height)}.dp)`,
  ];
  const [shadow] = visibleShadows(node);
  if (shadow)
    lines.push(
      `.shadow(elevation = ${codeNumber(shadow.blur)}.dp${nodeShape ? `, shape = ${nodeShape}` : ''}) // approximates the drop shadow`,
    );
  if (nodeShape)
    lines.push(`.clip(${nodeShape})${hasCornerRadius(node) ? note(tokens.cornerRadius) : ''}`);
  const [fill] = visibleFills(node);
  if (fill && node.type !== 'text') {
    const call = fill.type === 'solid' ? 'background' : 'background(brush = ';
    lines.push(
      fill.type === 'solid'
        ? `.${call}(${brush(fill)})${note(tokens.fill)}`
        : `.${call}${brush(fill)})${note(tokens.fill)}`,
    );
  }
  const [stroke] = visibleStrokes(node);
  if (stroke && node.type !== 'text') {
    const shapeArgument = nodeShape ? `, ${nodeShape}` : '';
    lines.push(
      `.border(${codeNumber(stroke.weight)}.dp, ${composeColor(stroke.color, stroke.opacity)}${shapeArgument})${note(tokens.stroke)}`,
    );
  }
  if (node.rotation !== 0) lines.push(`.rotate(${codeNumber(node.rotation)}f)`);
  if (node.opacity < 1) lines.push(`.alpha(${codeNumber(node.opacity)}f)${note(tokens.opacity)}`);
  return lines;
}

function modifierBlock(
  node: DxhNode,
  document: DxhDocument,
  extra: readonly string[] = [],
): string[] {
  const chain = [...extra, ...modifiers(node, document)];
  return [`${INDENT}modifier = Modifier`, ...chain.map((line) => `${INDENT}${INDENT}${line}`)];
}

function textCall(node: TextNode, document: DxhDocument): string[] {
  const tokens = layerTokens(document, node);
  const [fill] = visibleFills(node);
  const argumentsList = [
    `${INDENT}text = ${JSON.stringify(node.characters)},`,
    ...modifierBlock(node, document).map((line, index, all) =>
      index === all.length - 1 ? `${line},` : line,
    ),
  ];
  if (fill?.type === 'solid')
    argumentsList.push(
      `${INDENT}color = ${composeColor(fill.color, fill.opacity)},${note(tokens.fill)}`,
    );
  argumentsList.push(
    `${INDENT}fontSize = ${codeNumber(node.fontSize)}.sp,${note(tokens.text)}`,
    `${INDENT}fontWeight = FontWeight.${WEIGHTS[node.fontWeight] ?? 'Normal'},`,
    `${INDENT}fontFamily = FontFamily.Default, // ${node.fontFamily}`,
  );
  if (node.italic) argumentsList.push(`${INDENT}fontStyle = FontStyle.Italic,`);
  if (node.lineHeight !== null)
    argumentsList.push(`${INDENT}lineHeight = ${codeNumber(node.lineHeight)}.sp,`);
  argumentsList.push(
    `${INDENT}letterSpacing = ${codeNumber(node.letterSpacing)}.sp,`,
    `${INDENT}textAlign = TextAlign.${TEXT_ALIGN[node.textAlign] ?? 'Start'},`,
  );
  return ['Text(', ...argumentsList, ')'];
}

function layoutCall(node: FrameNode, document: DxhDocument): string[] {
  const auto = node.autoLayout;
  if (!auto) return [];
  const tokens = layerTokens(document, node);
  const isRow = auto.direction === 'horizontal';
  const { top, right, bottom, left } = auto.padding;
  const padding = `.padding(start = ${codeNumber(left)}.dp, top = ${codeNumber(top)}.dp, end = ${codeNumber(right)}.dp, bottom = ${codeNumber(bottom)}.dp)${note(tokens.padding)}`;
  const spacing =
    auto.primaryAlign === 'space-between'
      ? 'Arrangement.SpaceBetween'
      : `Arrangement.spacedBy(${codeNumber(auto.gap)}.dp)`;
  const block = modifierBlock(node, document);
  const lines = [isRow ? 'Row(' : 'Column(', ...block, `${INDENT}${INDENT}${padding},`];
  lines.push(
    isRow
      ? `${INDENT}horizontalArrangement = ${spacing},${note(tokens.gap)}`
      : `${INDENT}verticalArrangement = ${spacing},${note(tokens.gap)}`,
    isRow
      ? `${INDENT}verticalAlignment = Alignment.${VERTICAL[auto.counterAlign] ?? 'Top'},`
      : `${INDENT}horizontalAlignment = Alignment.${HORIZONTAL[auto.counterAlign] ?? 'Start'},`,
    `) {`,
    `${INDENT}// ${String(node.childIds.length)} child layers`,
    '}',
  );
  return lines;
}

export function composeCode(document: DxhDocument, node: DxhNode): string {
  const body =
    node.type === 'text'
      ? textCall(node, document)
      : node.type === 'frame' && node.autoLayout
        ? layoutCall(node, document)
        : ['Box(', ...modifierBlock(node, document), ')'];
  return [`// ${node.name}`, ...body].join('\n');
}
