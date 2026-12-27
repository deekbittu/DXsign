// Picks the style a Fill, Text or Effects section uses, or makes a new style from the
// selection. Choosing "No style" detaches the layers and keeps their current look.
import { ActionButton, Flex, Item, Picker } from '@adobe/react-spectrum';
import { selectVisibleDocument, useDocumentStore } from '../../document/documentStore';
import type { StyleType } from '../../document/library/libraryTypes';
import type { DxhNode } from '../../document/nodes/nodeTypes';
import {
  applyStyleToSelection,
  createStyleFromSelection,
} from '../../editor/actions/libraryActions';
import { messages } from '../messages';
import { flushLiveChange, sharedValue } from './selectionEdits';

const text = messages.library;
const NONE = 'none';

function CreateStyleButton({ type }: { readonly type: StyleType }) {
  return (
    <ActionButton
      onPress={() => {
        flushLiveChange();
        createStyleFromSelection(type);
      }}
    >
      {text.createStyle}
    </ActionButton>
  );
}

export function StylePicker({
  type,
  nodes,
}: {
  readonly type: StyleType;
  readonly nodes: readonly DxhNode[];
}) {
  const styles = useDocumentStore((state) => selectVisibleDocument(state).styles);
  const options = Object.values(styles).filter((style) => style.type === type);
  const linked = sharedValue(nodes, (node) => node.styleIds?.[type] ?? NONE);
  const items = [
    { key: NONE, name: text.noStyle },
    ...options.map((style) => ({ key: style.id, name: style.name })),
  ];
  return (
    <Flex gap="size-100" alignItems="end">
      {options.length > 0 ? (
        <Picker
          label={text.style}
          flex={1}
          minWidth={0}
          selectedKey={linked}
          placeholder={messages.properties.mixed}
          items={items}
          onSelectionChange={(key) => {
            flushLiveChange();
            applyStyleToSelection(type, key === NONE || key === null ? null : String(key));
          }}
        >
          {(item) => <Item key={item.key}>{item.name}</Item>}
        </Picker>
      ) : null}
      {linked === NONE || options.length === 0 ? <CreateStyleButton type={type} /> : null}
    </Flex>
  );
}
