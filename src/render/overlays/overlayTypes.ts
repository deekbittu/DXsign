// What the renderer draws on top of the design: selection, hover, guides and grids.
import type { Rect } from '../../document/geometry/rect';
import type { NodeId } from '../../document/nodes/nodeTypes';
import type { ViewOptions } from '../../editor/editorStore';
import type { SnapGuide } from '../../editor/snapping/snapTypes';
import type { PointRef } from '../../editor/vector/pointEditState';
import type { OverlayColors } from '../canvasColors';
import type { TextEditOverlay } from './drawTextEditing';

export interface OverlayState {
  readonly selectedIds: readonly NodeId[];
  readonly hoveredId: NodeId | null;
  readonly marquee: Rect | null;
  readonly guides: readonly SnapGuide[];
  readonly view: ViewOptions;
  readonly colors: OverlayColors;
  /** The vector layer open for point editing, and its selected point. */
  readonly pointEdit: { readonly layerId: NodeId; readonly selected: PointRef | null } | null;
  /** The text layer being typed into, and the selected range of its text. */
  readonly textEdit: TextEditOverlay | null;
}
