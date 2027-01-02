// Every properties section for the selected layers. With several layers selected, a note
// explains that changes apply to all of them. Groups have no look of their own, so they
// show only position, size and layer settings. Text layers add the Text section, frames
// the Auto Layout section; constraints and sizing show where they apply. Sticky notes
// show their color and author, board shapes their outline and fill, connectors their
// path, arrows and label, sections their title and color, stamps which stamp they are, tables their rows and
// columns.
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
import { StickySection } from '../whiteboard/StickySection';
import { ShapeSection } from '../whiteboard/ShapeSection';
import { ConnectorSection } from '../whiteboard/ConnectorSection';
import { SectionPanel } from '../whiteboard/SectionPanel';
import { StampPanel } from '../whiteboard/StampPanel';
import { TablePanel } from '../whiteboard/TablePanel';
import { isTable } from '../../whiteboard/tables/tables';
import { isSection } from '../../whiteboard/sections/sections';
import { isSticky } from '../../whiteboard/stickies/stickyFit';
import type { FrameNode, GroupNode } from '../../document/nodes/nodeTypes';

const isBoardShape = (node: DxhNode): node is FrameNode =>
  node.type === 'frame' && node.boardShape !== undefined;
const isStamp = (node: DxhNode): node is FrameNode =>
  node.type === 'frame' && node.stamp !== undefined;
const isConnector = (node: DxhNode): node is GroupNode =>
  node.type === 'group' && node.connector !== undefined;

function BoardShapeProperties({ nodes }: { readonly nodes: readonly DxhNode[] }) {
  return (
    <>
      <ShapeSection shapes={nodes.filter(isBoardShape)} />
      <AlignSection nodes={nodes} />
      <TransformSection nodes={nodes} />
      <LayerSection nodes={nodes} />
    </>
  );
}

function ConnectorProperties({ nodes }: { readonly nodes: readonly DxhNode[] }) {
  return (
    <>
      <ConnectorSection connectors={nodes.filter(isConnector)} />
      <LayerSection nodes={nodes} />
    </>
  );
}

function SectionProperties({ nodes }: { readonly nodes: readonly DxhNode[] }) {
  return (
    <>
      <SectionPanel sections={nodes.filter(isSection)} />
      <AlignSection nodes={nodes} />
      <TransformSection nodes={nodes} />
      <LayerSection nodes={nodes} />
      <ExportSection nodes={nodes} />
    </>
  );
}

function TableProperties({ table }: { readonly table: FrameNode }) {
  return (
    <>
      <TablePanel table={table} />
      <AlignSection nodes={[table]} />
      <TransformSection nodes={[table]} />
      <LayerSection nodes={[table]} />
      <ExportSection nodes={[table]} />
    </>
  );
}

function StampProperties({ nodes }: { readonly nodes: readonly DxhNode[] }) {
  return (
    <>
      <StampPanel stamps={nodes.filter(isStamp)} />
      <AlignSection nodes={nodes} />
      <TransformSection nodes={nodes} />
      <LayerSection nodes={nodes} />
    </>
  );
}

function StickyProperties({ nodes }: { readonly nodes: readonly DxhNode[] }) {
  const stickies = nodes.filter(isSticky);
  return (
    <>
      <StickySection stickies={stickies} />
      <AlignSection nodes={nodes} />
      <TransformSection nodes={nodes} />
      <LayerSection nodes={nodes} />
      <ExportSection nodes={nodes} />
    </>
  );
}

export function SelectionProperties({ nodes }: { readonly nodes: readonly DxhNode[] }) {
  if (nodes.length > 0 && nodes.every(isSticky)) return <StickyProperties nodes={nodes} />;
  if (nodes.length > 0 && nodes.every(isBoardShape)) return <BoardShapeProperties nodes={nodes} />;
  if (nodes.length > 0 && nodes.every(isConnector)) return <ConnectorProperties nodes={nodes} />;
  if (nodes.length > 0 && nodes.every(isSection)) return <SectionProperties nodes={nodes} />;
  if (nodes.length > 0 && nodes.every(isStamp)) return <StampProperties nodes={nodes} />;
  const [only] = nodes;
  if (nodes.length === 1 && isTable(only)) return <TableProperties table={only} />;
  return <DesignProperties nodes={nodes} />;
}

function DesignProperties({ nodes }: { readonly nodes: readonly DxhNode[] }) {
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
