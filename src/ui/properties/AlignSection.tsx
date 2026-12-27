// Align and distribute buttons for the selection. One layer aligns to its parent frame;
// several align to each other. Distribute needs three or more layers.
import { ActionGroup, Item, Text } from '@adobe/react-spectrum';
import AlignBottom from '@spectrum-icons/workflow/AlignBottom';
import AlignCenter from '@spectrum-icons/workflow/AlignCenter';
import AlignLeft from '@spectrum-icons/workflow/AlignLeft';
import AlignMiddle from '@spectrum-icons/workflow/AlignMiddle';
import AlignRight from '@spectrum-icons/workflow/AlignRight';
import AlignTop from '@spectrum-icons/workflow/AlignTop';
import DistributeSpaceHoriz from '@spectrum-icons/workflow/DistributeSpaceHoriz';
import DistributeSpaceVert from '@spectrum-icons/workflow/DistributeSpaceVert';
import type { ReactElement } from 'react';
import { MIN_TO_DISTRIBUTE, type AlignEdge } from '../../document/layout/align';
import type { DxhNode } from '../../document/nodes/nodeTypes';
import { alignSelection, distributeSelection } from '../../editor/actions/layoutActions';
import { messages } from '../messages';
import { PropertySection } from './fields';
import { flushLiveChange } from './selectionEdits';

const text = messages.layoutProperties;

const BUTTONS: readonly { key: string; label: string; icon: ReactElement }[] = [
  { key: 'left', label: text.alignments.left, icon: <AlignLeft /> },
  { key: 'center-x', label: text.alignments['center-x'], icon: <AlignCenter /> },
  { key: 'right', label: text.alignments.right, icon: <AlignRight /> },
  { key: 'top', label: text.alignments.top, icon: <AlignTop /> },
  { key: 'center-y', label: text.alignments['center-y'], icon: <AlignMiddle /> },
  { key: 'bottom', label: text.alignments.bottom, icon: <AlignBottom /> },
  { key: 'horizontal', label: text.distributions.horizontal, icon: <DistributeSpaceHoriz /> },
  { key: 'vertical', label: text.distributions.vertical, icon: <DistributeSpaceVert /> },
];
const EDGES: readonly string[] = ['left', 'center-x', 'right', 'top', 'center-y', 'bottom'];

function run(key: string): void {
  flushLiveChange();
  if (key === 'horizontal' || key === 'vertical') distributeSelection(key);
  else if (EDGES.includes(key)) alignSelection(key as AlignEdge);
}

export function AlignSection({ nodes }: { readonly nodes: readonly DxhNode[] }) {
  const disabled = nodes.length < MIN_TO_DISTRIBUTE ? ['horizontal', 'vertical'] : [];
  return (
    <PropertySection title={messages.properties.sections.align}>
      <ActionGroup
        aria-label={text.align}
        isQuiet
        density="compact"
        buttonLabelBehavior="hide"
        overflowMode="wrap"
        disabledKeys={disabled}
        onAction={(key) => {
          run(String(key));
        }}
      >
        {BUTTONS.map((button) => (
          <Item key={button.key} aria-label={button.label}>
            {button.icon}
            <Text>{button.label}</Text>
          </Item>
        ))}
      </ActionGroup>
    </PropertySection>
  );
}
