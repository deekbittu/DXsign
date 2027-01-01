// The measurement Inspect mode is showing right now, for the panel to list beside the red
// lines on the canvas: the layer measured to and the space on each side.
import { useMemo } from 'react';
import { selectVisibleDocument, useDocumentStore } from '../../document/documentStore';
import { useEditorStore } from '../../editor/editorStore';
import { syncedScene } from '../../editor/tools/editorContext';
import { useInspectStore } from '../editing/inspectState';
import { measureTarget } from './measureTarget';
import { measureBetween, type MeasureLine } from './spacing';

export interface ShownMeasurement {
  readonly otherName: string;
  readonly lines: readonly MeasureLine[];
}

export function useMeasurement(): ShownMeasurement | null {
  const document = useDocumentStore(selectVisibleDocument);
  const selectedIds = useEditorStore((state) => state.selectedIds);
  const hoveredId = useEditorStore((state) => state.hoveredId);
  const measureToParent = useInspectStore((state) => state.measureToParent);
  return useMemo(() => {
    const target = measureTarget(document, syncedScene(), {
      selectedIds,
      hoveredId,
      measureToParent,
    });
    if (!target?.other || !target.otherId) return null;
    const { lines } = measureBetween(target.selected, target.other);
    const otherName = document.nodes[target.otherId]?.name ?? '';
    return lines.length > 0 ? { otherName, lines } : null;
  }, [document, selectedIds, hoveredId, measureToParent]);
}
