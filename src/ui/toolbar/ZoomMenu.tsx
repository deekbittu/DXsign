// The zoom button in the status bar: shows the zoom level and opens a menu of zoom
// commands and view options (rulers, pixel grid, layout grids, snap to pixels).
import {
  ActionButton,
  Item,
  Keyboard,
  Menu,
  MenuTrigger,
  Section,
  Text,
} from '@adobe/react-spectrum';
import type { Key } from 'react';
import {
  zoomIn,
  zoomOut,
  zoomTo100,
  zoomToFit,
  zoomToSelection,
} from '../../editor/actions/viewActions';
import { zoomPercent } from '../../editor/camera/camera';
import { useEditorStore, type ViewOptions } from '../../editor/editorStore';
import { messages } from '../messages';

const ZOOM_ACTIONS: Readonly<Record<string, { label: string; keys: string; run: () => void }>> = {
  zoomIn: { label: messages.zoom.zoomIn, keys: '+', run: zoomIn },
  zoomOut: { label: messages.zoom.zoomOut, keys: '−', run: zoomOut },
  zoomTo100: { label: messages.zoom.zoomTo100, keys: '⇧0', run: zoomTo100 },
  zoomToFit: { label: messages.zoom.zoomToFit, keys: '⇧1', run: zoomToFit },
  zoomToSelection: { label: messages.zoom.zoomToSelection, keys: '⇧2', run: zoomToSelection },
};

const VIEW_OPTIONS: Readonly<Record<keyof ViewOptions, string>> = {
  showRulers: messages.zoom.showRulers,
  showPixelGrid: messages.zoom.showPixelGrid,
  showLayoutGrids: messages.zoom.showLayoutGrids,
  snapToPixels: messages.zoom.snapToPixels,
};

function isViewOption(key: Key): key is keyof ViewOptions {
  return typeof key === 'string' && key in VIEW_OPTIONS;
}

export function ZoomMenu() {
  const percent = useEditorStore((state) => zoomPercent(state.camera));
  const view = useEditorStore((state) => state.view);
  const toggleView = useEditorStore((state) => state.toggleView);
  const checked = (Object.keys(VIEW_OPTIONS) as (keyof ViewOptions)[]).filter(
    (option) => view[option],
  );
  const onAction = (key: Key) => {
    if (isViewOption(key)) toggleView(key);
    else ZOOM_ACTIONS[String(key)]?.run();
  };
  return (
    <MenuTrigger>
      <ActionButton isQuiet aria-label={messages.zoom.menuLabel}>
        <Text>{messages.status.zoom(percent)}</Text>
      </ActionButton>
      <Menu onAction={onAction} selectionMode="multiple" selectedKeys={checked}>
        <Section>
          {Object.entries(ZOOM_ACTIONS).map(([key, action]) => (
            <Item key={key} textValue={action.label}>
              <Text>{action.label}</Text>
              <Keyboard>{action.keys}</Keyboard>
            </Item>
          ))}
        </Section>
        <Section>
          {Object.entries(VIEW_OPTIONS).map(([key, label]) => (
            <Item key={key}>{label}</Item>
          ))}
        </Section>
      </Menu>
    </MenuTrigger>
  );
}
