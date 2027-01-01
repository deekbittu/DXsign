// One row of the layers panel: open/close arrow, layer type icon, name (double-click or
// Enter to rename), a mark on frames that are ready for dev, and buttons to hide or lock
// the layer.
import { useState, type KeyboardEvent, type ReactElement } from 'react';
import { Button, TreeItemContent } from 'react-aria-components';
import Artboard from '@spectrum-icons/workflow/Artboard';
import CheckmarkCircle from '@spectrum-icons/workflow/CheckmarkCircle';
import ChevronDown from '@spectrum-icons/workflow/ChevronDown';
import ChevronRight from '@spectrum-icons/workflow/ChevronRight';
import Ellipse from '@spectrum-icons/workflow/Ellipse';
import Anchor from '@spectrum-icons/workflow/Anchor';
import TextIcon from '@spectrum-icons/workflow/Text';
import Group from '@spectrum-icons/workflow/Group';
import Line from '@spectrum-icons/workflow/Line';
import LockClosed from '@spectrum-icons/workflow/LockClosed';
import LockOpen from '@spectrum-icons/workflow/LockOpen';
import Polygon from '@spectrum-icons/workflow/Polygon';
import Rectangle from '@spectrum-icons/workflow/Rectangle';
import StarOutline from '@spectrum-icons/workflow/StarOutline';
import Visibility from '@spectrum-icons/workflow/Visibility';
import VisibilityOff from '@spectrum-icons/workflow/VisibilityOff';
import type { DxhNode, NodeType } from '../../document/nodes/nodeTypes';
import { isReadyForDev } from '../../inspect/readyForDev/readyCommands';
import { renameLayer, setLayersLocked, setLayersVisible } from '../../editor/actions/layerActions';
import { messages } from '../messages';
import { useLayerRenameStore } from './layerRenameStore';
import type { LayerRow } from './layerTreeModel';

const INDENT_PX = 14;

const TYPE_ICONS: Record<NodeType, () => ReactElement> = {
  frame: () => <Artboard size="XS" />,
  group: () => <Group size="XS" />,
  rectangle: () => <Rectangle size="XS" />,
  ellipse: () => <Ellipse size="XS" />,
  polygon: () => <Polygon size="XS" />,
  star: () => <StarOutline size="XS" />,
  line: () => <Line size="XS" />,
  vector: () => <Anchor size="XS" />,
  text: () => <TextIcon size="XS" />,
};

function NameField({ node }: { node: DxhNode }) {
  const [value, setValue] = useState(node.name);
  const stop = () => {
    useLayerRenameStore.getState().setRenaming(null);
  };
  const onKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    event.stopPropagation();
    if (event.key === 'Enter') event.currentTarget.blur();
    if (event.key === 'Escape') stop();
  };
  return (
    <input
      className="dxh-layer-name-field"
      aria-label={messages.layerTree.nameLabel}
      value={value}
      autoFocus
      onFocus={(event) => {
        event.currentTarget.select();
      }}
      onChange={(event) => {
        setValue(event.target.value);
      }}
      onKeyDown={onKeyDown}
      onPointerDown={(event) => {
        event.stopPropagation();
      }}
      onBlur={() => {
        renameLayer(node.id, value);
        stop();
      }}
    />
  );
}

function LayerFlags({ node }: { node: DxhNode }) {
  const { hide, show, lock, unlock } = messages.layerTree;
  return (
    <span className="dxh-layer-flags">
      <Button
        className="dxh-layer-flag"
        data-active={!node.visible || undefined}
        aria-label={node.visible ? hide(node.name) : show(node.name)}
        onPress={() => {
          setLayersVisible([node.id], !node.visible);
        }}
      >
        {node.visible ? <Visibility size="XS" /> : <VisibilityOff size="XS" />}
      </Button>
      <Button
        className="dxh-layer-flag"
        data-active={node.locked || undefined}
        aria-label={node.locked ? unlock(node.name) : lock(node.name)}
        onPress={() => {
          setLayersLocked([node.id], !node.locked);
        }}
      >
        {node.locked ? <LockClosed size="XS" /> : <LockOpen size="XS" />}
      </Button>
    </span>
  );
}

export function LayerRowContent({ row }: { row: LayerRow }) {
  const isRenaming = useLayerRenameStore((state) => state.renamingId === row.id);
  const { node } = row;
  return (
    <TreeItemContent>
      {({ hasChildItems, isExpanded, level }) => (
        <div
          className="dxh-layer-row"
          data-hidden={!node.visible || undefined}
          style={{ paddingInlineStart: (level - 1) * INDENT_PX }}
        >
          {hasChildItems ? (
            <Button slot="chevron" className="dxh-layer-chevron">
              {isExpanded ? <ChevronDown size="XS" /> : <ChevronRight size="XS" />}
            </Button>
          ) : (
            <span className="dxh-layer-chevron" />
          )}
          <span className="dxh-layer-icon">{TYPE_ICONS[node.type]()}</span>
          {isRenaming ? (
            <NameField node={node} />
          ) : (
            <span className="dxh-layer-name">{node.name}</span>
          )}
          {isReadyForDev(node) ? (
            <span className="dxh-layer-ready">
              <CheckmarkCircle size="XS" aria-label={messages.layerTree.readyMark} />
            </span>
          ) : null}
          <LayerFlags node={node} />
        </div>
      )}
    </TreeItemContent>
  );
}
