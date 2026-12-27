// Every properties section for the selected layers. With several layers selected, a note
// explains that changes apply to all of them. Groups have no look of their own, so they
// show only position, size and layer settings. Text layers add the Text section.
import type { DxhNode } from '../../document/nodes/nodeTypes';
import { messages } from '../messages';
import { EffectsSection } from './EffectsSection';
import { Note, PropertySection } from './fields';
import { FillsSection } from './FillsSection';
import { LayerSection } from './LayerSection';
import { StrokesSection } from './StrokesSection';
import { TextSection } from './TextSection';
import { TransformSection } from './TransformSection';

export function SelectionProperties({ nodes }: { readonly nodes: readonly DxhNode[] }) {
  const hasFills = nodes.some((node) => node.type !== 'line');
  const onlyGroups = nodes.every((node) => node.type === 'group');
  const textNodes = nodes.filter((node) => node.type === 'text');
  const onlyText = textNodes.length === nodes.length;
  return (
    <>
      {nodes.length > 1 ? (
        <PropertySection title={messages.properties.sections.layer}>
          <Note>{messages.properties.multipleSelected(nodes.length)}</Note>
        </PropertySection>
      ) : null}
      <TransformSection nodes={nodes} />
      <LayerSection nodes={nodes} />
      {onlyText ? <TextSection nodes={textNodes} /> : null}
      {onlyGroups ? null : (
        <>
          {hasFills ? <FillsSection nodes={nodes} /> : null}
          <StrokesSection nodes={nodes} />
          <EffectsSection nodes={nodes} />
        </>
      )}
    </>
  );
}
