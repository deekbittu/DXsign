// The fills of the selected layers, bottom to top as stored, shown top first like a layer
// list. Each change applies to the same fill on every selected layer.
import type { DxhNode, Paint } from '../../document/nodes/nodeTypes';
import { newFill } from '../../document/nodes/paintDefaults';
import { messages } from '../messages';
import { Note, PropertySection } from './fields';
import { FillRow, type PaintEditor } from './FillRow';
import { removeAt, updateAt } from './listEdits';
import { StylePicker } from './StylePicker';
import { commitChange, previewChange, type NodeChange } from './selectionEdits';

const text = messages.properties;
const label = messages.commands.changeProperty(text.sections.fill);

function onFill(index: number, update: (paint: Paint) => Paint): NodeChange {
  return (node) => (node.fills[index] ? { fills: updateAt(node.fills, index, update) } : null);
}

function editorFor(index: number): PaintEditor {
  return {
    commit: (update) => {
      commitChange(label, onFill(index, update));
    },
    live: (update) => {
      previewChange(label, onFill(index, update));
    },
    remove: () => {
      commitChange(label, (node) => ({ fills: removeAt(node.fills, index) }));
    },
  };
}

export function FillsSection({ nodes }: { readonly nodes: readonly DxhNode[] }) {
  const fills = nodes[0]?.fills ?? [];
  const order = fills.map((_, index) => index).reverse();
  return (
    <PropertySection
      title={text.sections.fill}
      addLabel={text.actions.addFill}
      onAdd={() => {
        commitChange(label, (node) => ({ fills: [...node.fills, newFill()] }));
      }}
    >
      <StylePicker type="fill" nodes={nodes} />
      {fills.length === 0 ? <Note>{text.emptyFills}</Note> : null}
      {order.map((index) => {
        const paint = fills[index];
        return paint ? (
          <FillRow key={index} paint={paint} index={index} editor={editorFor(index)} />
        ) : null;
      })}
    </PropertySection>
  );
}
