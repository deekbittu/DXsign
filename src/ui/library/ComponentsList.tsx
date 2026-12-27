// The components in the design, from every page, each with an Insert button that puts an
// instance in the middle of the view. Variant sets show once, named after the set.
import { ActionButton, Flex, Text } from '@adobe/react-spectrum';
import Add from '@spectrum-icons/workflow/Add';
import { selectDocument, useDocumentStore } from '../../document/documentStore';
import { isComponent } from '../../document/components/instanceTree';
import { componentSetOf } from '../../document/components/variants';
import type { DxhDocument } from '../../document/documentModel';
import type { FrameNode } from '../../document/nodes/nodeTypes';
import { insertInstance } from '../../editor/actions/libraryActions';
import { messages } from '../messages';
import { LibraryGroup } from './LibraryGroup';

const text = messages.library;

/** One entry per component, or per set for variants (inserting its first variant). */
function listComponents(document: DxhDocument): { name: string; component: FrameNode }[] {
  const seenSets = new Set<string>();
  const entries: { name: string; component: FrameNode }[] = [];
  for (const node of Object.values(document.nodes)) {
    if (!isComponent(node) || node.sourceId) continue;
    const set = componentSetOf(document, node.id);
    if (set && seenSets.has(set.id)) continue;
    if (set) seenSets.add(set.id);
    entries.push({ name: set?.name ?? node.name, component: node });
  }
  return entries.sort((a, b) => a.name.localeCompare(b.name));
}

export function ComponentsList() {
  const document = useDocumentStore(selectDocument);
  const entries = listComponents(document);
  return (
    <LibraryGroup title={text.components} empty={entries.length === 0 ? text.noComponents : null}>
      {entries.map(({ name, component }) => (
        <Flex key={component.id} alignItems="center" gap="size-100">
          <Text flex={1} UNSAFE_style={{ overflow: 'hidden', textOverflow: 'ellipsis' }}>
            {name}
          </Text>
          <ActionButton
            isQuiet
            aria-label={text.insert(name)}
            onPress={() => {
              insertInstance(component.id);
            }}
          >
            <Add />
          </ActionButton>
        </Flex>
      ))}
    </LibraryGroup>
  );
}
