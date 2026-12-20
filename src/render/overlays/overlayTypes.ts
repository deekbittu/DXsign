// What the renderer draws on top of the design: selection, hover, guides and grids.
import type { Rect } from '../../document/geometry/rect';
import type { NodeId } from '../../document/nodes/nodeTypes';
import type { ViewOptions } from '../../editor/editorStore';
import type { SnapGuide } from '../../editor/snapping/snapTypes';
import type { OverlayColors } from '../canvasColors';

export interface OverlayState {
  readonly selectedIds: readonly NodeId[];
  readonly hoveredId: NodeId | null;
  readonly marquee: Rect | null;
  readonly guides: readonly SnapGuide[];
  readonly view: ViewOptions;
  readonly colors: OverlayColors;
}
