// Every Inspect panel section for one layer, in panel order: size and position, Auto
// Layout, typography, fills, strokes and effects. Sections with nothing to show are left out.
import type { DxhDocument } from '../../document/documentModel';
import type { DxhNode } from '../../document/nodes/nodeTypes';
import { autoLayoutSection, layoutSection } from './layoutValues';
import { effectsSection, fillsSection, strokesSection, typographySection } from './styleValues';
import type { InspectSection, ValueOptions } from './valueTypes';

export function layerValues(
  document: DxhDocument,
  node: DxhNode,
  options: ValueOptions,
): InspectSection[] {
  const sections = [
    layoutSection(document, node),
    node.type === 'frame' ? autoLayoutSection(document, node) : null,
    node.type === 'text' ? typographySection(document, node) : null,
    fillsSection(document, node, options),
    strokesSection(document, node, options),
    effectsSection(document, node, options),
  ];
  return sections.filter((item): item is InspectSection => item !== null);
}
