// The Size and position and Auto Layout sections of the Inspect panel: size, position
// (in the parent's coordinates), rotation, corner radius, opacity, blend mode, how the
// layer sizes inside Auto Layout, and a frame's own Auto Layout settings.
import type { DxhDocument } from '../../document/documentModel';
import type { DxhNode, FrameNode } from '../../document/nodes/nodeTypes';
import { hasCornerRadius } from '../../document/nodes/nodeTypes';
import { messages } from '../../ui/messages';
import { formatPercent } from './colorFormats';
import { variableName } from './tokenNames';
import { formatNumber, withToken, type InspectRow, type InspectSection } from './valueTypes';

const fields = messages.properties.fields;
const layout = messages.layoutProperties;
const text = messages.inspect;

function sizeRows(document: DxhDocument, node: DxhNode): InspectRow[] {
  const rows: InspectRow[] = [
    withToken(
      { label: fields.width, value: formatNumber(node.width) },
      variableName(document, node, 'width'),
    ),
    withToken(
      { label: fields.height, value: formatNumber(node.height) },
      variableName(document, node, 'height'),
    ),
    { label: fields.x, value: formatNumber(node.x) },
    { label: fields.y, value: formatNumber(node.y) },
  ];
  if (node.rotation !== 0) {
    rows.push({ label: fields.rotation, value: text.degrees(formatNumber(node.rotation)) });
  }
  return rows;
}

function lookRows(document: DxhDocument, node: DxhNode): InspectRow[] {
  const rows: InspectRow[] = [];
  if (hasCornerRadius(node) && node.cornerRadius > 0) {
    const row = { label: fields.cornerRadius, value: formatNumber(node.cornerRadius) };
    rows.push(withToken(row, variableName(document, node, 'cornerRadius')));
  }
  if (node.opacity < 1) {
    const row = { label: fields.opacity, value: formatPercent(node.opacity) };
    rows.push(withToken(row, variableName(document, node, 'opacity')));
  }
  if (node.blendMode !== 'normal') {
    rows.push({ label: fields.blendMode, value: messages.properties.blendModes[node.blendMode] });
  }
  return rows;
}

/** Hug or fill, shown only for layers an Auto Layout frame places. */
function sizingRows(document: DxhDocument, node: DxhNode): InspectRow[] {
  const parent = document.nodes[node.parentId];
  if (parent?.type !== 'frame' || !parent.autoLayout || !node.layoutSizing) return [];
  return [
    { label: layout.width, value: layout.sizings[node.layoutSizing.horizontal] },
    { label: layout.height, value: layout.sizings[node.layoutSizing.vertical] },
  ];
}

export function layoutSection(document: DxhDocument, node: DxhNode): InspectSection {
  return {
    id: 'layout',
    title: text.sections.layout,
    rows: [...sizeRows(document, node), ...lookRows(document, node), ...sizingRows(document, node)],
  };
}

export function autoLayoutSection(document: DxhDocument, node: FrameNode): InspectSection | null {
  const auto = node.autoLayout;
  if (!auto) return null;
  const { top, right, bottom, left } = auto.padding;
  const padding = [top, right, bottom, left].map(formatNumber).join(' ');
  const rows: InspectRow[] = [
    { label: layout.direction, value: layout.directions[auto.direction] },
    withToken(
      { label: layout.gap, value: formatNumber(auto.gap) },
      variableName(document, node, 'gap'),
    ),
    withToken({ label: text.padding, value: padding }, variableName(document, node, 'padding')),
    { label: layout.primaryAlign, value: layout.primaryAligns[auto.primaryAlign] },
    { label: layout.counterAlign, value: layout.counterAligns[auto.counterAlign] },
  ];
  if (auto.wrap) rows.push({ label: layout.wrap, value: text.yes });
  return { id: 'autoLayout', title: messages.properties.sections.autoLayout, rows };
}
