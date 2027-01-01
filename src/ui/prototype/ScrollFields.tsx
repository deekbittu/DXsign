// Scrolling settings in the Prototype panel: how a selected frame scrolls, and whether a
// layer inside a frame stays in place while that frame scrolls (a fixed header, say).
import { Checkbox } from '@adobe/react-spectrum';
import { updateNodesCommand } from '../../document/commands/updateNodes';
import type { DxhDocument } from '../../document/documentModel';
import type { DxhNode } from '../../document/nodes/nodeTypes';
import { runCommand } from '../../editor/tools/editorContext';
import { messages } from '../messages';
import { Note, PickerProp, PropertySection } from '../properties/fields';

const text = messages.prototype;

interface ScrollFieldsProps {
  readonly document: DxhDocument;
  readonly node: DxhNode;
}

export function ScrollFields({ document, node }: ScrollFieldsProps) {
  const inFrame = document.nodes[node.parentId]?.type === 'frame';
  if (node.type !== 'frame' && !inFrame) return null;
  return (
    <PropertySection title={text.scrollingHeading}>
      {node.type === 'frame' ? (
        <>
          <PickerProp
            label={text.scrollingLabel}
            value={node.scrolling ?? 'none'}
            options={text.scrollings}
            onChange={(scrolling) => {
              runCommand(
                updateNodesCommand(messages.commands.changeScrolling, { [node.id]: { scrolling } }),
              );
            }}
          />
          <Note>{text.scrollingHint}</Note>
        </>
      ) : null}
      {inFrame ? (
        <Checkbox
          isSelected={node.scrollBehavior === 'fixed'}
          onChange={(isFixed) => {
            const scrollBehavior = isFixed ? 'fixed' : 'scrolls';
            runCommand(
              updateNodesCommand(messages.commands.changeScrollBehavior, {
                [node.id]: { scrollBehavior },
              }),
            );
          }}
        >
          {text.fixedLabel}
        </Checkbox>
      ) : null}
    </PropertySection>
  );
}
