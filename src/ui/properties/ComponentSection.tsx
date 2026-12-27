// The Component section. For one instance: its variant and property controls, and reset,
// detach and select-main buttons. For a component: a short note. For a layer inside a
// component: buttons that turn it into a component property. Otherwise: Create component,
// or Combine as variants when several components are selected.
import { ActionButton, Flex } from '@adobe/react-spectrum';
import { selectVisibleDocument, useDocumentStore } from '../../document/documentStore';
import { addComponentPropertyCommand } from '../../document/components/componentCommands';
import { closest, isComponent } from '../../document/components/instanceTree';
import type { DxhDocument } from '../../document/documentModel';
import type { DxhNode } from '../../document/nodes/nodeTypes';
import {
  combineSelectionAsVariants,
  createComponentFromSelection,
} from '../../editor/actions/libraryActions';
import { messages } from '../messages';
import { Note, PropertySection } from './fields';
import { InstanceFields } from './InstanceFields';
import { commitCommand, flushLiveChange } from './selectionEdits';

const text = messages.library;

function Button({ label, onPress }: { readonly label: string; readonly onPress: () => void }) {
  return (
    <ActionButton
      alignSelf="start"
      onPress={() => {
        flushLiveChange();
        onPress();
      }}
    >
      {label}
    </ActionButton>
  );
}

/** Buttons that let instances of the surrounding component show, hide or retype a layer. */
function PropertyButtons({ node, document }: { node: DxhNode; document: DxhDocument }) {
  const component = closest(document, node.parentId, isComponent);
  if (!component || node.sourceId) return null;
  const add = (type: 'boolean' | 'text') => {
    const defaultValue =
      type === 'boolean' ? node.visible : node.type === 'text' ? node.characters : '';
    const id = `prop_${node.id}_${type}`;
    commitCommand(
      addComponentPropertyCommand(component.id, {
        id,
        name: node.name,
        type,
        defaultValue,
        targetIds: [node.id],
      }),
    );
  };
  return (
    <Flex gap="size-100" wrap>
      <Button
        label={text.addBooleanProperty}
        onPress={() => {
          add('boolean');
        }}
      />
      {node.type === 'text' ? (
        <Button
          label={text.addTextProperty}
          onPress={() => {
            add('text');
          }}
        />
      ) : null}
    </Flex>
  );
}

function SingleLayer({ node, document }: { node: DxhNode; document: DxhDocument }) {
  if (node.type === 'frame' && node.instance)
    return <InstanceFields instance={node} document={document} />;
  if (isComponent(node)) {
    return (
      <>
        <Note>{text.isComponent}</Note>
        <Note>{text.componentProperties(node.component?.properties.length ?? 0)}</Note>
      </>
    );
  }
  return (
    <>
      <PropertyButtons node={node} document={document} />
      {node.sourceId ? null : (
        <Button label={text.createComponent} onPress={createComponentFromSelection} />
      )}
    </>
  );
}

export function ComponentSection({ nodes }: { readonly nodes: readonly DxhNode[] }) {
  const document = useDocumentStore(selectVisibleDocument);
  const [first] = nodes;
  if (!first) return null;
  const allComponents = nodes.every((node) => isComponent(node));
  return (
    <PropertySection title={text.component}>
      {nodes.length === 1 ? (
        <SingleLayer node={first} document={document} />
      ) : allComponents ? (
        <Button label={text.combineVariants} onPress={combineSelectionAsVariants} />
      ) : (
        <Button label={text.createComponent} onPress={createComponentFromSelection} />
      )}
    </PropertySection>
  );
}
