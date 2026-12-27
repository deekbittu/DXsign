// Every properties section for the selected layers. With several layers selected, a note
// explains that changes apply to all of them. Groups have no look of their own, so they
// show only position, size and layer settings. Text layers add the Text section, frames
// the Auto Layout section; constraints and sizing show where they apply.
import { selectVisibleDocument, useDocumentStore } from '../../document/documentStore';
import type { DxhNode } from '../../document/nodes/nodeTypes';
import { messages } from '../messages';
import { AlignSection } from './AlignSection';
import { AutoLayoutSection } from './AutoLayoutSection';
import { ComponentSection } from './ComponentSection';
import { ConstraintsSection } from './ConstraintsSection';
import { EffectsSection } from './EffectsSection';
import { ExportSection } from './ExportSection';
import { Note, PropertySection } from './fields';
import { FillsSection } from './FillsSection';
import { LayerSection } from './LayerSection';
import { StrokesSection } from './StrokesSection';
import { TextSection } from './TextSection';
import { TransformSection } from './TransformSection';
import { VariablesSection } from './VariablesSection';

export function SelectionProperties({ nodes }: { readonly nodes: readonly DxhNode[] }) {
  const hasFills = nodes.some((node) => node.type !== 'line');
  const onlyGroups = nodes.every((node) => node.type === 'group');
  const textNodes = nodes.filter((node) => node.type === 'text');
  const onlyText = textNodes.length === nodes.length;
  const frames = nodes.filter((node) => node.type === 'frame');
  const allNodes = useDocumentStore((state) => selectVisibleDocument(state).nodes);
  const placed = nodes.map((node) => ({ node, parent: allNodes[node.parentId] }));
  return (
    <>
      {nodes.length > 1 ? (
        <PropertySection title={messages.properties.sections.layer}>
          <Note>{messages.properties.multipleSelected(nodes.length)}</Note>
        </PropertySection>
      ) : null}
      <ComponentSection nodes={nodes} />
      <AlignSection nodes={nodes} />
      <TransformSection nodes={nodes} />
      <ConstraintsSection items={placed} />
      {frames.length === nodes.length ? <AutoLayoutSection frames={frames} /> : null}
      <LayerSection nodes={nodes} />
      {onlyText ? <TextSection nodes={textNodes} /> : null}
      {onlyGroups ? null : (
        <>
          {hasFills ? <FillsSection nodes={nodes} /> : null}
          <StrokesSection nodes={nodes} />
          <EffectsSection nodes={nodes} />
          <VariablesSection nodes={nodes} />
        </>
      )}
      <ExportSection nodes={nodes} />
    </>
  );
}
