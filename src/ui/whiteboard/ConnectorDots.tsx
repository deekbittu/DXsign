// With the connector tool, the layer under the pointer shows a dot in the middle of each
// side: pressing on a dot attaches the connector to that side. The dots only show where to
// press; the canvas handles the press itself.
import { selectVisibleDocument, useDocumentStore } from '../../document/documentStore';
import { pageBounds } from '../../document/geometry/nodeTransform';
import { pageToScreen } from '../../editor/camera/camera';
import { useEditorStore } from '../../editor/editorStore';

const DOT_SIZE_PX = 10;
const HALF = 0.5;

export function ConnectorDots() {
  const tool = useEditorStore((state) => state.tool);
  const hoveredId = useEditorStore((state) => state.hoveredId);
  const camera = useEditorStore((state) => state.camera);
  const document = useDocumentStore(selectVisibleDocument);
  const node = hoveredId ? document.nodes[hoveredId] : undefined;
  if (tool !== 'connector' || !node) return null;
  const box = pageBounds(document, node);
  const middleX = box.x + box.width * HALF;
  const middleY = box.y + box.height * HALF;
  const points = [
    { x: middleX, y: box.y },
    { x: box.x + box.width, y: middleY },
    { x: middleX, y: box.y + box.height },
    { x: box.x, y: middleY },
  ].map((point) => pageToScreen(camera, point));
  return (
    <>
      {points.map((point) => (
        <div
          key={`${String(point.x)},${String(point.y)}`}
          aria-hidden="true"
          style={{
            position: 'absolute',
            left: point.x - DOT_SIZE_PX * HALF,
            top: point.y - DOT_SIZE_PX * HALF,
            width: DOT_SIZE_PX,
            height: DOT_SIZE_PX,
            borderRadius: '50%',
            background: 'var(--spectrum-global-color-static-white, #fff)',
            border: '2px solid var(--spectrum-accent-background-color-default, #0e9f9a)',
            pointerEvents: 'none',
            boxSizing: 'border-box',
          }}
        />
      ))}
    </>
  );
}
