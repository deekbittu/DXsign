// Checks styles and variables: creating a style links the layer, changing the style
// changes every linked layer, editing a linked field by hand unlinks it, and variables
// follow the mode picked by the nearest frame.
import { sampleDesign } from '../../testing/sampleDesign';
import { updateNodesCommand } from '../commands/updateNodes';
import { solidPaint } from '../nodes/createNode';
import {
  addModeCommand,
  bindVariableCommand,
  createStyleCommand,
  deleteStyleCommand,
  putVariableCommand,
  setModeCommand,
  styleFromNode,
  updateStyleCommand,
} from './libraryCommands';
import type { DxhVariable, FillStyle } from './libraryTypes';

const RED = '#ff0000';
const BLUE = '#0000ff';

describe('styles', () => {
  it('links, updates every user, and unlinks on a hand edit', () => {
    const { document, inner, loose } = sampleDesign();
    const style = styleFromNode(inner, 'fill', 'style_a', 'Brand') as FillStyle;
    let doc = createStyleCommand(style, [inner.id, loose.id]).do(document);
    expect(doc.nodes[loose.id]?.fills).toEqual(inner.fills);
    doc = updateStyleCommand({ ...style, paints: [solidPaint(RED)] }).do(doc);
    expect(doc.nodes[inner.id]?.fills[0]).toMatchObject({ color: RED });
    expect(doc.nodes[loose.id]?.fills[0]).toMatchObject({ color: RED });
    doc = updateNodesCommand('x', { [loose.id]: { fills: [solidPaint(BLUE)] } }).do(doc);
    expect(doc.nodes[loose.id]?.styleIds).toBeUndefined();
    doc = updateNodesCommand('move', { [inner.id]: { x: 5 } }).do(doc);
    expect(doc.nodes[inner.id]?.styleIds).toEqual({ fill: 'style_a' });
    const deleted = deleteStyleCommand('style_a').do(doc);
    expect(deleted.nodes[inner.id]).toMatchObject({ fills: [{ color: RED }] });
    expect(deleted.nodes[inner.id]?.styleIds).toBeUndefined();
  });
});

describe('variables', () => {
  it('copies the value for the frame mode and follows mode changes', () => {
    const { document, frame, inner } = sampleDesign();
    const variable: DxhVariable = {
      id: 'var_a',
      name: 'Surface',
      type: 'color',
      values: { mode_default: RED },
    };
    let doc = putVariableCommand(variable, 'add').do(document);
    doc = addModeCommand({ id: 'mode_dark', name: 'Dark' }).do(doc);
    doc = putVariableCommand(
      { ...variable, values: { mode_default: RED, mode_dark: BLUE } },
      'edit',
    ).do(doc);
    doc = bindVariableCommand([inner.id], 'fill', 'var_a').do(doc);
    expect(doc.nodes[inner.id]?.fills[0]).toMatchObject({ color: RED });
    doc = setModeCommand([frame.id], 'mode_dark').do(doc);
    expect(doc.nodes[inner.id]?.fills[0]).toMatchObject({ color: BLUE });
    const radius = bindVariableCommand([inner.id], 'width', 'var_a').do(doc);
    expect(radius.nodes[inner.id]?.width).toBe(inner.width);
  });
});
