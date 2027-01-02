// A small version 12 .dxh design for the Inspect tests: a card frame with Auto Layout
// holding a heading (text style), a line of body text and a button rectangle that uses a
// fill style, a radius variable and a drop shadow.
const PAGE_ID = 'page_inspect';
const base = {
  rotation: 0,
  visible: true,
  locked: false,
  opacity: 1,
  blendMode: 'normal',
  strokes: [],
  effects: [],
};
const solid = (color: string) => [{ type: 'solid', color, opacity: 1, visible: true }];

function text(id: string, name: string, y: number, extra: Record<string, unknown>) {
  return {
    id,
    type: 'text',
    name,
    parentId: 'node_card',
    x: 24,
    y,
    width: 272,
    height: 28,
    ...base,
    fills: solid('#1b1b1b'),
    characters: name,
    fontFamily: 'IBM Plex Sans',
    fontWeight: 400,
    italic: false,
    fontSize: 14,
    lineHeight: 20,
    letterSpacing: 0,
    textAlign: 'left',
    verticalAlign: 'top',
    sizing: 'fixed',
    ...extra,
  };
}

export function buildInspectDocument(): string {
  const nodes = {
    node_card: {
      id: 'node_card',
      type: 'frame',
      name: 'Card',
      parentId: PAGE_ID,
      x: 0,
      y: 0,
      width: 320,
      height: 200,
      ...base,
      cornerRadius: 16,
      fills: solid('#ffffff'),
      strokes: [{ color: '#e0e0e0', opacity: 1, visible: true, weight: 1, align: 'inside' }],
      clipContent: true,
      childIds: ['node_title', 'node_body', 'node_button'],
      layoutGrids: [],
      autoLayout: {
        direction: 'vertical',
        gap: 12,
        padding: { top: 24, right: 24, bottom: 24, left: 24 },
        wrap: false,
        primaryAlign: 'start',
        counterAlign: 'start',
      },
    },
    node_title: text('node_title', 'Order summary', 24, {
      fontWeight: 600,
      fontSize: 20,
      lineHeight: 28,
      styleIds: { text: 'style_heading' },
    }),
    node_body: text('node_body', 'Three items, ready to ship', 64, {}),
    node_button: {
      id: 'node_button',
      type: 'rectangle',
      name: 'Button',
      parentId: 'node_card',
      x: 24,
      y: 96,
      width: 140,
      height: 40,
      ...base,
      cornerRadius: 8,
      fills: solid('#0e9f9a'),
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
    },
  };
  return JSON.stringify({
    formatVersion: 12,
    type: 'design',
    id: 'doc_inspect',
    name: 'Inspect sample',
    pages: [{ id: PAGE_ID, name: 'Page 1', childIds: ['node_card'] }],
    nodes,
    assets: {},
    styles: {
      style_primary: {
        id: 'style_primary',
        type: 'fill',
        name: 'Brand / Primary',
        paints: solid('#0e9f9a'),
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
      modes: [{ id: 'mode_default', name: 'Default' }],
      variables: {
        var_radius: {
          id: 'var_radius',
          name: 'radius/md',
          type: 'number',
          values: { mode_default: 8 },
        },
      },
    },
  });
}
