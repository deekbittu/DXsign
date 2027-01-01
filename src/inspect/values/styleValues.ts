// The Typography, Fills, Strokes and Effects sections of the Inspect panel. Colors use the
// chosen format; a section that comes from a style carries the style's name, and a color
// driven by a variable carries the variable's name. Hidden fills and effects are left out.
import type { DxhDocument } from '../../document/documentModel';
import type { DxhNode, Effect, Paint, TextNode } from '../../document/nodes/nodeTypes';
import { messages } from '../../ui/messages';
import { formatColor, formatPercent } from './colorFormats';
import { styleName, variableName } from './tokenNames';
import {
  formatNumber,
  withToken,
  type InspectRow,
  type InspectSection,
  type ValueOptions,
} from './valueTypes';

const props = messages.properties;
const type = messages.textProperties;
const text = messages.inspect;

function section(base: Omit<InspectSection, 'token'>, token: string | null): InspectSection | null {
  return base.rows.length > 0 ? withToken(base, token) : null;
}

export function typographySection(document: DxhDocument, node: TextNode): InspectSection | null {
  const weightName = type.weights[node.fontWeight];
  const rows: InspectRow[] = [
    { label: type.font, value: node.fontFamily },
    {
      label: type.weight,
      value: weightName ? `${String(node.fontWeight)} ${weightName}` : String(node.fontWeight),
    },
    { label: type.size, value: formatNumber(node.fontSize) },
    {
      label: type.lineHeight,
      value: node.lineHeight === null ? text.auto : formatNumber(node.lineHeight),
    },
    { label: type.letterSpacing, value: formatNumber(node.letterSpacing) },
    { label: type.align, value: text.textAligns[node.textAlign] },
  ];
  if (node.italic) rows.splice(2, 0, { label: type.italic, value: text.yes });
  const base = { id: 'typography' as const, title: text.sections.typography, rows };
  return section(base, styleName(document, node, 'text'));
}

function paintRow(paint: Paint, options: ValueOptions): InspectRow {
  const label = props.fillTypes[paint.type];
  if (paint.type === 'solid') {
    const value = formatColor(paint.color, paint.opacity, options.colorFormat);
    return { label, value, swatch: { color: paint.color, opacity: paint.opacity } };
  }
  if (paint.type === 'image') return { label, value: props.scaleModes[paint.scaleMode] };
  const stops = paint.stops
    .map((stop) =>
      text.stopAt(
        formatColor(stop.color, stop.opacity, options.colorFormat),
        formatPercent(stop.position),
      ),
    )
    .join(', ');
  const value = paint.opacity < 1 ? `${stops} (${formatPercent(paint.opacity)})` : stops;
  const first = paint.stops[0];
  return first
    ? { label, value, swatch: { color: first.color, opacity: first.opacity } }
    : { label, value };
}

export function fillsSection(
  document: DxhDocument,
  node: DxhNode,
  options: ValueOptions,
): InspectSection | null {
  const fillVariable = variableName(document, node, 'fill');
  const rows = node.fills
    .filter((paint) => paint.visible)
    .map((paint, index) => {
      const row = paintRow(paint, options);
      return index === 0 ? withToken(row, fillVariable) : row;
    });
  const base = { id: 'fills' as const, title: text.sections.fills, rows };
  return section(base, styleName(document, node, 'fill'));
}

export function strokesSection(
  document: DxhDocument,
  node: DxhNode,
  options: ValueOptions,
): InspectSection | null {
  const strokeVariable = variableName(document, node, 'stroke');
  const rows = node.strokes
    .filter((stroke) => stroke.visible)
    .flatMap((stroke, index): InspectRow[] => {
      const color: InspectRow = {
        label: props.fields.color,
        value: formatColor(stroke.color, stroke.opacity, options.colorFormat),
        swatch: { color: stroke.color, opacity: stroke.opacity },
      };
      return [
        index === 0 ? withToken(color, strokeVariable) : color,
        { label: props.fields.weight, value: formatNumber(stroke.weight) },
        { label: props.fields.align, value: props.strokeAligns[stroke.align] },
      ];
    });
  return section({ id: 'strokes', title: text.sections.strokes, rows }, null);
}

function effectRow(effect: Effect, options: ValueOptions): InspectRow {
  const label = props.effectTypes[effect.type];
  if (!('color' in effect)) {
    return { label, value: formatNumber(effect.radius) };
  }
  const offsets = [effect.x, effect.y, effect.blur, effect.spread].map(formatNumber).join(' ');
  const color = formatColor(effect.color, effect.opacity, options.colorFormat);
  return {
    label,
    value: `${offsets} ${color}`,
    swatch: { color: effect.color, opacity: effect.opacity },
  };
}

export function effectsSection(
  document: DxhDocument,
  node: DxhNode,
  options: ValueOptions,
): InspectSection | null {
  const rows = node.effects
    .filter((effect) => effect.visible)
    .map((effect) => effectRow(effect, options));
  const base = { id: 'effects' as const, title: text.sections.effects, rows };
  return section(base, styleName(document, node, 'effect'));
}
