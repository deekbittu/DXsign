// SwiftUI for one layer. Shapes become Rectangle, RoundedRectangle or Ellipse with their
// fill, stroke, size, shadow and opacity; text becomes Text with its font settings; an Auto
// Layout frame becomes a VStack or HStack. Sizes are points, the same numbers as the design.
// Values from styles and variables get the token's name in a comment.
import type { DxhDocument } from '../../document/documentModel';
import type { DxhNode, FrameNode, Paint, TextNode } from '../../document/nodes/nodeTypes';
import { hasCornerRadius } from '../../document/nodes/nodeTypes';
import {
  codeNumber,
  layerTokens,
  unitChannels,
  visibleFills,
  visibleShadows,
  visibleStrokes,
} from './codeShared';

const INDENT = '    ';
const HALF = 0.5;
const WEIGHTS: Readonly<Record<number, string>> = {
  100: 'ultraLight',
  200: 'thin',
  300: 'light',
  400: 'regular',
  500: 'medium',
  600: 'semibold',
  700: 'bold',
  800: 'heavy',
  900: 'black',
};
const ALIGN: Readonly<Record<string, string>> = {
  start: 'leading',
  center: 'center',
  end: 'trailing',
};
const VERTICAL_ALIGN: Readonly<Record<string, string>> = {
  start: 'top',
  center: 'center',
  end: 'bottom',
};

export function swiftColor(hex: string, opacity: number): string {
  const [red, green, blue] = unitChannels(hex);
  const base = `Color(red: ${String(red)}, green: ${String(green)}, blue: ${String(blue)})`;
  return opacity < 1 ? `${base}.opacity(${codeNumber(opacity)})` : base;
}

function note(token: string | null): string {
  return token ? ` // ${token}` : '';
}

function paintStyle(paint: Paint): string {
  if (paint.type === 'solid') return swiftColor(paint.color, paint.opacity);
  if (paint.type === 'image') return 'Color.clear // image fill';
  const colors = paint.stops.map((stop) => swiftColor(stop.color, stop.opacity)).join(', ');
  const kind = paint.type === 'radial' ? 'RadialGradient' : 'LinearGradient';
  const points =
    paint.type === 'radial'
      ? 'center: .center, startRadius: 0, endRadius: 100'
      : `startPoint: UnitPoint(x: ${codeNumber(paint.from.x)}, y: ${codeNumber(paint.from.y)}), endPoint: UnitPoint(x: ${codeNumber(paint.to.x)}, y: ${codeNumber(paint.to.y)})`;
  return `${kind}(colors: [${colors}], ${points})`;
}

function shapeName(node: DxhNode): string {
  if (node.type === 'ellipse') return 'Ellipse()';
  if (hasCornerRadius(node) && node.cornerRadius > 0) {
    return `RoundedRectangle(cornerRadius: ${codeNumber(node.cornerRadius)})`;
  }
  return 'Rectangle()';
}

function frameModifier(node: DxhNode): string {
  return `.frame(width: ${codeNumber(node.width)}, height: ${codeNumber(node.height)})`;
}

/** Modifiers every layer can have; stacks place their frame themselves, before the background. */
function commonModifiers(node: DxhNode, document: DxhDocument, withFrame: boolean): string[] {
  const tokens = layerTokens(document, node);
  const modifiers = withFrame ? [frameModifier(node)] : [];
  const [stroke] = visibleStrokes(node);
  if (stroke && node.type !== 'text') {
    const color = swiftColor(stroke.color, stroke.opacity);
    modifiers.push(
      `.overlay(${shapeName(node)}.stroke(${color}, lineWidth: ${codeNumber(stroke.weight)}))${note(tokens.stroke)}`,
    );
  }
  for (const shadow of visibleShadows(node)) {
    const color = swiftColor(shadow.color, shadow.opacity);
    modifiers.push(
      `.shadow(color: ${color}, radius: ${codeNumber(shadow.blur * HALF)}, x: ${codeNumber(shadow.x)}, y: ${codeNumber(shadow.y)})`,
    );
  }
  if (node.rotation !== 0)
    modifiers.push(`.rotationEffect(.degrees(${codeNumber(node.rotation)}))`);
  if (node.opacity < 1)
    modifiers.push(`.opacity(${codeNumber(node.opacity)})${note(tokens.opacity)}`);
  return modifiers;
}

function textView(node: TextNode, document: DxhDocument): string[] {
  const tokens = layerTokens(document, node);
  const weight = WEIGHTS[node.fontWeight] ?? 'regular';
  const font = `.font(.custom("${node.fontFamily}", size: ${codeNumber(node.fontSize)}).weight(.${weight}))`;
  const lines = [`Text(${JSON.stringify(node.characters)})`, `${font}${note(tokens.text)}`];
  if (node.italic) lines.push('.italic()');
  if (node.lineHeight !== null) {
    lines.push(`.lineSpacing(${codeNumber(Math.max(0, node.lineHeight - node.fontSize))})`);
  }
  if (node.letterSpacing !== 0) lines.push(`.tracking(${codeNumber(node.letterSpacing)})`);
  const [fill] = visibleFills(node);
  if (fill?.type === 'solid') {
    lines.push(`.foregroundStyle(${swiftColor(fill.color, fill.opacity)})${note(tokens.fill)}`);
  }
  return lines;
}

function stackView(node: FrameNode, document: DxhDocument): string[] {
  const auto = node.autoLayout;
  if (!auto) return [];
  const tokens = layerTokens(document, node);
  const isRow = auto.direction === 'horizontal';
  const alignment = isRow ? VERTICAL_ALIGN[auto.counterAlign] : ALIGN[auto.counterAlign];
  const { top, right, bottom, left } = auto.padding;
  const insets = `EdgeInsets(top: ${codeNumber(top)}, leading: ${codeNumber(left)}, bottom: ${codeNumber(bottom)}, trailing: ${codeNumber(right)})`;
  const lines = [
    `${isRow ? 'HStack' : 'VStack'}(alignment: .${alignment ?? 'center'}, spacing: ${codeNumber(auto.gap)}) {${note(tokens.gap)}`,
    `${INDENT}// ${String(node.childIds.length)} child layers`,
    '}',
    `.padding(${insets})${note(tokens.padding)}`,
    frameModifier(node),
  ];
  const [fill] = visibleFills(node);
  if (fill) lines.push(`.background(${paintStyle(fill)})${note(tokens.fill)}`);
  if (node.cornerRadius > 0) {
    lines.push(
      `.clipShape(RoundedRectangle(cornerRadius: ${codeNumber(node.cornerRadius)}))${note(tokens.cornerRadius)}`,
    );
  }
  return lines;
}

function shapeView(node: DxhNode, document: DxhDocument): string[] {
  const tokens = layerTokens(document, node);
  const [fill] = visibleFills(node);
  const radiusNote = hasCornerRadius(node) ? note(tokens.cornerRadius) : '';
  const lines = [`${shapeName(node)}${radiusNote}`];
  if (fill) lines.push(`.fill(${paintStyle(fill)})${note(tokens.fill)}`);
  return lines;
}

export function swiftUiCode(document: DxhDocument, node: DxhNode): string {
  const view =
    node.type === 'text'
      ? textView(node, document)
      : node.type === 'frame' && node.autoLayout
        ? stackView(node, document)
        : shapeView(node, document);
  const [first = '', ...rest] = view;
  const isStack = first.includes('Stack(');
  const modifiers = [...rest, ...commonModifiers(node, document, !isStack)];
  const body = isStack ? [first, ...modifiers] : [first, ...modifiers.map((line) => INDENT + line)];
  return [`// ${node.name}`, ...body].join('\n');
}
