// Tests the Inspect panel's sections: values, color formats and style and variable names.
import { describe, expect, it } from 'vitest';
import type { DxhDocument } from '../../document/documentModel';
import { createText, solidStroke } from '../../document/nodes/createNode';
import type { DxhNode, RectangleNode } from '../../document/nodes/nodeTypes';
import { sampleDesign } from '../../testing/sampleDesign';
import { layerValues } from './layerValues';

const HEX = { colorFormat: 'hex' } as const;

function withNode(document: DxhDocument, node: DxhNode): DxhDocument {
  return { ...document, nodes: { ...document.nodes, [node.id]: node } };
}

function styledRectangle() {
  const { document, inner } = sampleDesign();
  const rectangle: RectangleNode = {
    ...inner,
    cornerRadius: 8,
    opacity: 0.5,
    fills: [{ type: 'solid', color: '#1a73e8', opacity: 1, visible: true }],
    strokes: [solidStroke('#000000', 2)],
    effects: [
      {
        type: 'drop-shadow',
        color: '#000000',
        opacity: 0.25,
        x: 0,
        y: 4,
        blur: 12,
        spread: 0,
        visible: true,
      },
    ],
    styleIds: { fill: 'style_brand' },
    bindings: { cornerRadius: 'var_radius' },
  };
  const library: DxhDocument = {
    ...document,
    styles: {
      style_brand: { id: 'style_brand', type: 'fill', name: 'Brand / Primary', paints: [] },
    },
    variables: {
      ...document.variables,
      variables: {
        var_radius: { id: 'var_radius', name: 'radius/md', type: 'number', values: {} },
      },
    },
  };
  return { document: withNode(library, rectangle), rectangle };
}

describe('layerValues', () => {
  it('lists size, look, fills, strokes and effects', () => {
    const { document, rectangle } = styledRectangle();
    const sections = layerValues(document, rectangle, HEX);
    expect(sections.map((section) => section.id)).toEqual([
      'layout',
      'fills',
      'strokes',
      'effects',
    ]);
    const layout = sections[0]?.rows.map((row) => `${row.label}=${row.value}`);
    expect(layout).toEqual([
      'Width=50',
      'Height=50',
      'X=10',
      'Y=20',
      'Corner radius=8',
      'Opacity=50%',
    ]);
    expect(sections[1]?.rows[0]?.value).toBe('#1A73E8');
    expect(sections[3]?.rows[0]?.value).toBe('0 4 12 0 #000000 25%');
  });

  it('shows style and variable names', () => {
    const { document, rectangle } = styledRectangle();
    const sections = layerValues(document, rectangle, HEX);
    expect(sections[1]?.token).toBe('Brand / Primary');
    expect(sections[0]?.rows.find((row) => row.label === 'Corner radius')?.token).toBe('radius/md');
  });

  it('writes colors in the chosen format', () => {
    const { document, rectangle } = styledRectangle();
    const sections = layerValues(document, rectangle, { colorFormat: 'rgb' });
    expect(sections[1]?.rows[0]?.value).toBe('rgb(26, 115, 232)');
  });

  it('shows typography for text layers', () => {
    const { document, frame } = sampleDesign();
    const text = {
      ...createText({ parentId: frame.id, x: 0, y: 0, width: 100, height: 20 }, 'fixed'),
      fontWeight: 600,
      lineHeight: 24,
    };
    const sections = layerValues(withNode(document, text), text, HEX);
    const typography = sections.find((section) => section.id === 'typography');
    expect(typography?.rows.map((row) => row.value)).toContain('600 Semibold');
    expect(typography?.rows.map((row) => row.value)).toContain('24');
  });

  it('shows a frame’s Auto Layout settings', () => {
    const { document, frame } = sampleDesign();
    const auto = {
      ...frame,
      autoLayout: {
        direction: 'vertical' as const,
        gap: 12,
        padding: { top: 16, right: 24, bottom: 16, left: 24 },
        wrap: false,
        primaryAlign: 'start' as const,
        counterAlign: 'center' as const,
      },
    };
    const sections = layerValues(withNode(document, auto), auto, HEX);
    const rows = sections.find((section) => section.id === 'autoLayout')?.rows ?? [];
    expect(rows.map((row) => row.value)).toEqual([
      'Column',
      '12',
      '16 24 16 24',
      'Start',
      'Center',
    ]);
  });

  it('leaves out hidden fills and empty sections', () => {
    const { document, inner } = sampleDesign();
    const hidden = { ...inner, fills: inner.fills.map((fill) => ({ ...fill, visible: false })) };
    const sections = layerValues(withNode(document, hidden), hidden, HEX);
    expect(sections.map((section) => section.id)).toEqual(['layout']);
  });
});
