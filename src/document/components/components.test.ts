// Checks components and instances: an instance copies its component, follows changes to
// it, keeps hand edits as overrides, applies component properties, and can be detached.
// Also checks variants: names, options and switching.
import { sampleDesign } from '../../testing/sampleDesign';
import { deleteNodesCommand } from '../commands/deleteNodes';
import { updateNodesCommand } from '../commands/updateNodes';
import type { DxhDocument } from '../documentModel';
import { solidPaint } from '../nodes/createNode';
import type { FrameNode } from '../nodes/nodeTypes';
import {
  addComponentPropertyCommand,
  createComponentCommand,
  detachInstanceCommand,
  insertInstanceCommand,
  resetInstanceCommand,
  setPropertyValueCommand,
} from './componentCommands';
import { mirrorId } from './instanceTree';
import { findVariant, parseVariantName, variantOptions } from './variants';

const INSTANCE = 'node_inst';
const RED = '#ff0000';

function withInstance(): {
  document: DxhDocument;
  componentId: string;
  innerId: string;
  copyId: string;
} {
  const { document, frame, inner, pageId } = sampleDesign();
  let doc = createComponentCommand([frame.id], 'node_unused').do(document);
  const component = doc.nodes[frame.id] as FrameNode;
  doc = insertInstanceCommand(component, INSTANCE, {
    parentId: pageId,
    x: 700,
    y: 0,
    name: 'Card',
  }).do(doc);
  return {
    document: doc,
    componentId: frame.id,
    innerId: inner.id,
    copyId: mirrorId(INSTANCE, inner.id),
  };
}

describe('instances', () => {
  it('copies the component and follows changes to it', () => {
    const { document, innerId, copyId } = withInstance();
    expect(document.nodes[copyId]).toMatchObject({ parentId: INSTANCE, sourceId: innerId, x: 10 });
    const changed = updateNodesCommand('c', { [innerId]: { fills: [solidPaint(RED)], x: 30 } }).do(
      document,
    );
    expect(changed.nodes[copyId]).toMatchObject({ x: 30, fills: [{ color: RED }] });
    const removed = deleteNodesCommand([innerId]).do(document);
    expect(removed.nodes[copyId]).toBeUndefined();
  });

  it('keeps hand edits as overrides until reset, and detaches', () => {
    const { document, innerId, copyId } = withInstance();
    let doc = updateNodesCommand('o', { [copyId]: { fills: [solidPaint(RED)] } }).do(document);
    const info = (doc.nodes[INSTANCE] as FrameNode).instance;
    expect(info?.overrides[innerId]).toEqual({ fills: [solidPaint(RED)] });
    doc = updateNodesCommand('c', { [innerId]: { opacity: 0.5 } }).do(doc);
    expect(doc.nodes[copyId]).toMatchObject({ opacity: 0.5, fills: [{ color: RED }] });
    const reset = resetInstanceCommand(INSTANCE).do(doc);
    expect(reset.nodes[copyId]?.fills).toEqual(document.nodes[innerId]?.fills);
    const detached = detachInstanceCommand(INSTANCE).do(doc);
    expect(detached.nodes[INSTANCE]).not.toHaveProperty('instance');
    expect(detached.nodes[copyId]).not.toHaveProperty('sourceId');
  });

  it('applies boolean component properties', () => {
    const { document, componentId, innerId, copyId } = withInstance();
    const property = {
      id: 'p1',
      name: 'Show',
      type: 'boolean',
      defaultValue: true,
      targetIds: [innerId],
    } as const;
    let doc = addComponentPropertyCommand(componentId, property).do(document);
    doc = setPropertyValueCommand(INSTANCE, 'p1', false).do(doc);
    expect(doc.nodes[copyId]?.visible).toBe(false);
    expect(doc.nodes[innerId]?.visible).toBe(true);
  });
});

describe('variants', () => {
  it('reads names and finds the closest variant', () => {
    expect(parseVariantName('Size=Large, State=Hover')).toEqual({ Size: 'Large', State: 'Hover' });
    expect(parseVariantName('Button')).toEqual({});
    const make = (name: string) => ({ name }) as FrameNode;
    const variants = ['Size=S, State=On', 'Size=L, State=On', 'Size=L, State=Off'].map(make);
    expect(variantOptions(variants)).toEqual({ Size: ['S', 'L'], State: ['On', 'Off'] });
    expect(findVariant(variants, { Size: 'S', State: 'On' }, 'Size', 'L')?.name).toBe(
      'Size=L, State=On',
    );
  });
});
