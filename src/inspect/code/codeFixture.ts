// Test helper: a card frame with Auto Layout, a heading that uses a text style, and a
// button that uses a fill style, a radius variable, a stroke and a drop shadow, so every
// code generator can be checked against the same layers.
import type { DxhDocument } from '../../document/documentModel';
import { createRectangle, createText, solidStroke } from '../../document/nodes/createNode';
import type { FrameNode, RectangleNode, TextNode } from '../../document/nodes/nodeTypes';
import { sampleDesign } from '../../testing/sampleDesign';

export interface CodeFixture {
  readonly document: DxhDocument;
  readonly card: FrameNode;
  readonly heading: TextNode;
  readonly button: RectangleNode;
}

function makeHeading(parentId: string): TextNode {
  return {
    ...createText({ parentId, x: 24, y: 24, width: 272, height: 28 }, 'fixed'),
    name: 'Title',
    characters: 'Order <summary>',
    fontWeight: 600,
    fontSize: 20,
    lineHeight: 28,
    styleIds: { text: 'style_heading' },
  };
}

function makeButton(parentId: string): RectangleNode {
  return {
    ...createRectangle({ parentId, x: 24, y: 64, width: 140, height: 40 }, 'Button'),
    cornerRadius: 8,
    fills: [{ type: 'solid', color: '#0e9f9a', opacity: 1, visible: true }],
    strokes: [solidStroke('#000000', 1)],
    effects: [
      {
        type: 'drop-shadow',
        color: '#000000',
        opacity: 0.2,
        x: 0,
        y: 2,
        blur: 6,
        spread: 0,
        visible: true,
      },
    ],
    styleIds: { fill: 'style_primary' },
    bindings: { cornerRadius: 'var_radius' },
  };
}

function makeCard(frame: FrameNode, childIds: readonly string[]): FrameNode {
  return {
    ...frame,
    name: 'Card',
    cornerRadius: 16,
    childIds,
    autoLayout: {
      direction: 'vertical',
      gap: 12,
      padding: { top: 24, right: 24, bottom: 24, left: 24 },
      wrap: false,
      primaryAlign: 'start',
      counterAlign: 'center',
    },
  };
}

function withLibrary(document: DxhDocument, button: RectangleNode): DxhDocument {
  return {
    ...document,
    styles: {
      style_primary: {
        id: 'style_primary',
        type: 'fill',
        name: 'Brand / Primary',
        paints: button.fills,
      },
      style_heading: {
        id: 'style_heading',
        type: 'text',
        name: 'Heading / M',
        text: {
          fontFamily: 'IBM Plex Sans',
          fontWeight: 600,
          italic: false,
          fontSize: 20,
          lineHeight: 28,
          letterSpacing: 0,
        },
      },
    },
    variables: {
      ...document.variables,
      variables: {
        var_radius: { id: 'var_radius', name: 'radius/md', type: 'number', values: {} },
      },
    },
  };
}

export function codeFixture(): CodeFixture {
  const { document, frame } = sampleDesign();
  const heading = makeHeading(frame.id);
  const button = makeButton(frame.id);
  const card = makeCard(frame, [heading.id, button.id]);
  const nodes = { [card.id]: card, [heading.id]: heading, [button.id]: button };
  return { document: withLibrary({ ...document, nodes }, button), card, heading, button };
}
