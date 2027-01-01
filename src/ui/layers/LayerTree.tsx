// The layer tree of the current page, front-most layer first. Rows are virtualized, so
// a page with thousands of layers stays fast. Selecting rows selects layers on the
// canvas (and the other way round); dragging rows reorders layers or moves them into a
// frame or group, except in Inspect mode, where layers can't be changed.
import { useMemo, useState } from 'react';
import { usePrototypeModeStore } from '../../prototype/editing/prototypeMode';
import { useReadyFilterStore } from '../../inspect/readyForDev/readyFilter';
import { readyFrameIds } from '../../inspect/readyForDev/readyCommands';
import {
  Collection,
  DropIndicator,
  ListLayout,
  Tree,
  TreeItem,
  useDragAndDrop,
  Virtualizer,
  type DroppableCollectionReorderEvent,
  type Key,
  type Selection,
} from 'react-aria-components';
import { selectDocument, useDocumentStore } from '../../document/documentStore';
import { moveLayersCommand } from '../../document/commands/layerCommands';
import type { DxhDocument } from '../../document/documentModel';
import { pageNodesInPaintOrder } from '../../document/nodes/nodeTree';
import { isContainer } from '../../document/nodes/nodeTypes';
import { selectAll } from '../../editor/actions/selectionActions';
import { useEditorStore } from '../../editor/editorStore';
import { currentDocument, currentPageId, runCommand } from '../../editor/tools/editorContext';
import { messages } from '../messages';
import { LayerRowContent } from './LayerRowContent';
import { useLayerRenameStore } from './layerRenameStore';
import { ancestorIds, dropPlace, layerRows, type LayerRow } from './layerTreeModel';
import './layerTree.css';

const ROW_HEIGHT = 28;
const DRAG_TYPE = 'application/x-dxh-layer';

function renderRow(row: LayerRow) {
  return (
    <TreeItem
      id={row.id}
      textValue={row.node.name}
      hasChildItems={row.hasChildren}
      className="dxh-layer-item"
      onAction={() => {
        useLayerRenameStore.getState().setRenaming(row.id);
      }}
    >
      <LayerRowContent row={row} />
      {row.children ? <Collection items={row.children}>{renderRow}</Collection> : null}
    </TreeItem>
  );
}

function onSelectionChange(selection: Selection) {
  if (selection === 'all') selectAll();
  else useEditorStore.getState().select([...selection].map(String));
}

/** Moved layers keep their back-to-front order relative to each other. */
function siblingOrder(document: DxhDocument, ids: ReadonlySet<string>): string[] {
  return pageNodesInPaintOrder(document, currentPageId())
    .map((node) => node.id)
    .filter((id) => ids.has(id));
}

function onMove(event: DroppableCollectionReorderEvent) {
  const document = currentDocument();
  const moving = new Set([...event.keys].map(String));
  const place = dropPlace(document, moving, String(event.target.key), event.target.dropPosition);
  if (!place) return;
  runCommand(moveLayersCommand(siblingOrder(document, moving), place.parentId, place.index));
}

function useLayerDragAndDrop() {
  return useDragAndDrop<LayerRow>({
    getItems: (keys) => [...keys].map((key) => ({ [DRAG_TYPE]: String(key) })),
    acceptedDragTypes: [DRAG_TYPE],
    onMove,
    shouldAcceptItemDrop: (target) => {
      const node = currentDocument().nodes[String(target.key)];
      return node !== undefined && isContainer(node);
    },
    renderDropIndicator: (target) => <DropIndicator target={target} className="dxh-layer-drop" />,
  }).dragAndDropHooks;
}

/** Opens the frames and groups around newly selected layers, so the selection is in view. */
function useExpandedLayers(selectedIds: readonly string[]) {
  const [expanded, setExpanded] = useState<Set<Key>>(() => new Set());
  const [seenSelection, setSeenSelection] = useState(selectedIds);
  if (seenSelection !== selectedIds) {
    setSeenSelection(selectedIds);
    const missing = [...ancestorIds(currentDocument(), selectedIds)].filter(
      (id) => !expanded.has(id),
    );
    if (missing.length > 0) setExpanded(new Set([...expanded, ...missing]));
  }
  return [expanded, setExpanded] as const;
}

export function LayerTree() {
  const document = useDocumentStore(selectDocument);
  const editorPageId = useEditorStore((state) => state.currentPageId);
  const selectedIds = useEditorStore((state) => state.selectedIds);
  const pageId =
    editorPageId !== null && document.pages.some((page) => page.id === editorPageId)
      ? editorPageId
      : (document.pages[0]?.id ?? '');
  const [expanded, setExpanded] = useExpandedLayers(selectedIds);
  // The filter applies only while the page has marked frames, so the list never goes blank.
  const readyOnly =
    useReadyFilterStore((state) => state.readyOnly) && readyFrameIds(document, pageId).length > 0;
  const rows = useMemo(
    () => layerRows(document, pageId, expanded, readyOnly),
    [document, pageId, expanded, readyOnly],
  );
  const dragAndDropHooks = useLayerDragAndDrop();
  const isInspect = usePrototypeModeStore((state) => state.mode === 'inspect');
  return (
    <Virtualizer layout={ListLayout} layoutOptions={{ rowSize: ROW_HEIGHT }}>
      <Tree
        // Drag and drop hooks can't come and go on a mounted tree, so Inspect mode gets its own.
        key={isInspect ? 'inspect' : 'edit'}
        aria-label={messages.layerTree.label}
        className="dxh-layer-tree"
        items={rows}
        selectionMode="multiple"
        selectionBehavior="replace"
        selectedKeys={selectedIds}
        onSelectionChange={onSelectionChange}
        expandedKeys={expanded}
        onExpandedChange={setExpanded}
        {...(isInspect ? {} : { dragAndDropHooks })}
      >
        {renderRow}
      </Tree>
    </Virtualizer>
  );
}
