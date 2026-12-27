// Makes a vector layer from points on the page: works out its parent frame, its box and
// its points inside that box. Used by the pen and pencil tools.
import { createId } from '../../document/createId';
import { applyToPoint, invert } from '../../document/geometry/matrix';
import { pageMatrix } from '../../document/geometry/nodeTransform';
import { mapPaths, pathsBounds } from '../../document/geometry/vectorGeometry';
import {
  defaultBaseFields,
  DEFAULT_LINE_COLOR,
  solidStroke,
} from '../../document/nodes/createNode';
import type { VectorNode, VectorPath } from '../../document/nodes/nodeTypes';
import { messages } from '../../ui/messages';
import { currentDocument, currentPageId } from '../tools/editorContext';
import { parentFrameAt } from '../tools/shapeTool';

/** A vector layer for paths given in page coordinates, or null if they are empty. */
export function vectorFromPagePaths(
  pagePaths: readonly VectorPath[],
  id = createId('node'),
): VectorNode | null {
  const first = pagePaths[0]?.points[0];
  if (!first) return null;
  const parent = parentFrameAt(first);
  const toParent = parent ? invert(pageMatrix(currentDocument(), parent)) : null;
  const local = toParent
    ? mapPaths(pagePaths, (point) => applyToPoint(toParent, point))
    : [...pagePaths];
  const box = pathsBounds(local);
  if (!box) return null;
  return {
    id,
    type: 'vector',
    name: messages.layers.defaultNames.vector,
    parentId: parent?.id ?? currentPageId(),
    ...box,
    ...defaultBaseFields(null),
    strokes: [{ ...solidStroke(DEFAULT_LINE_COLOR), align: 'center' }],
    paths: mapPaths(local, (point) => ({ x: point.x - box.x, y: point.y - box.y })),
    fillRule: 'nonzero',
  };
}
