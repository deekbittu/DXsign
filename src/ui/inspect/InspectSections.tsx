// Draws the Inspect panel's sections for one layer, and the space to the layer being
// measured to. Every value is a row that copies itself when clicked.
import { useMemo } from 'react';
import { selectVisibleDocument, useDocumentStore } from '../../document/documentStore';
import type { DxhNode } from '../../document/nodes/nodeTypes';
import { useInspectStore } from '../../inspect/editing/inspectState';
import { useMeasurement } from '../../inspect/measure/useMeasurement';
import { layerValues } from '../../inspect/values/layerValues';
import { formatNumber, type InspectSection } from '../../inspect/values/valueTypes';
import { messages } from '../messages';
import { PropertySection } from '../properties/fields';
import { ValueRow } from './ValueRow';
import { CodeSection } from './CodeSection';

const text = messages.inspect;

function SectionView({ section }: { readonly section: InspectSection }) {
  return (
    <PropertySection title={section.title}>
      {section.token ? <ValueRow row={{ label: text.style, value: section.token }} /> : null}
      {section.rows.map((row, index) => (
        <ValueRow key={`${row.label}-${String(index)}`} row={row} />
      ))}
    </PropertySection>
  );
}

/** The space to the layer being measured to, the same numbers as the red lines. */
function SpacingValues() {
  const measurement = useMeasurement();
  if (!measurement) return null;
  const rows = measurement.lines.map((line) => ({
    label: text.sides[line.side],
    value: formatNumber(line.distance),
  }));
  return (
    <SectionView section={{ id: 'layout', title: text.spacingTo(measurement.otherName), rows }} />
  );
}

export function InspectSections({ node }: { readonly node: DxhNode }) {
  const document = useDocumentStore(selectVisibleDocument);
  const colorFormat = useInspectStore((state) => state.colorFormat);
  const sections = useMemo(
    () => layerValues(document, node, { colorFormat }),
    [document, node, colorFormat],
  );
  return (
    <>
      {sections.map((section) => (
        <SectionView key={section.id} section={section} />
      ))}
      <SpacingValues />
      <CodeSection node={node} />
    </>
  );
}
