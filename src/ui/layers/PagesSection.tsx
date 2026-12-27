// The pages list at the top of the layers panel: switch pages, add one, and rename or
// delete a page from its menu. The last page can't be deleted.
import { useState } from 'react';
import {
  ActionButton,
  ActionMenu,
  Button,
  ButtonGroup,
  Content,
  Dialog,
  DialogContainer,
  Flex,
  Form,
  Heading,
  Item,
  ListView,
  Text,
  TextField,
  View,
} from '@adobe/react-spectrum';
import Add from '@spectrum-icons/workflow/Add';
import type { Key, Selection } from 'react-aria-components';
import type { DxhPage } from '../../document/documentModel';
import { selectDocument, useDocumentStore } from '../../document/documentStore';
import { addPage, deletePage, renamePage, switchPage } from '../../editor/actions/pageActions';
import { currentPageId } from '../../editor/tools/editorContext';
import { useEditorStore } from '../../editor/editorStore';
import { messages } from '../messages';

const text = messages.pages;

function RenamePageDialog({ page, onClose }: { page: DxhPage; onClose: () => void }) {
  const [name, setName] = useState(page.name);
  const submit = () => {
    renamePage(page.id, name);
    onClose();
  };
  return (
    <Dialog size="S">
      <Heading>{text.rename}</Heading>
      <Content>
        <Form
          onSubmit={(event) => {
            event.preventDefault();
            submit();
          }}
        >
          <TextField label={text.nameLabel} value={name} onChange={setName} autoFocus />
        </Form>
      </Content>
      <ButtonGroup>
        <Button variant="secondary" onPress={onClose}>
          {text.cancel}
        </Button>
        <Button variant="accent" onPress={submit} isDisabled={name.trim() === ''}>
          {text.rename}
        </Button>
      </ButtonGroup>
    </Dialog>
  );
}

function onPageSelection(selection: Selection) {
  if (selection === 'all') return;
  const [pageId] = [...selection];
  if (pageId !== undefined) switchPage(String(pageId));
}

function PageList({ onRename }: { onRename: (page: DxhPage) => void }) {
  const pages = useDocumentStore((state) => selectDocument(state).pages);
  const editorPageId = useEditorStore((state) => state.currentPageId);
  const selected = editorPageId ?? currentPageId();
  const onMenu = (page: DxhPage, key: Key) => {
    if (key === 'rename') onRename(page);
    else deletePage(page.id);
  };
  return (
    <ListView
      aria-label={text.title}
      items={pages}
      selectionMode="single"
      selectionStyle="highlight"
      disallowEmptySelection
      selectedKeys={[selected]}
      onSelectionChange={onPageSelection}
      density="compact"
      isQuiet
      maxHeight="size-1700"
    >
      {(page) => (
        <Item key={page.id} textValue={page.name}>
          <Text>{page.name}</Text>
          <ActionMenu
            aria-label={text.actions(page.name)}
            disabledKeys={pages.length <= 1 ? ['delete'] : []}
            onAction={(key) => {
              onMenu(page, key);
            }}
          >
            <Item key="rename">{text.rename}</Item>
            <Item key="delete">{text.delete}</Item>
          </ActionMenu>
        </Item>
      )}
    </ListView>
  );
}

export function PagesSection() {
  const [renaming, setRenaming] = useState<DxhPage | null>(null);
  return (
    <View borderBottomWidth="thin" borderColor="default" paddingBottom="size-50">
      <Flex alignItems="center" justifyContent="space-between" marginStart="size-150">
        <Heading level={2} margin={0} UNSAFE_className="dxh-panel-title">
          {text.title}
        </Heading>
        <ActionButton isQuiet aria-label={text.add} onPress={addPage}>
          <Add />
        </ActionButton>
      </Flex>
      <PageList onRename={setRenaming} />
      <DialogContainer
        onDismiss={() => {
          setRenaming(null);
        }}
      >
        {renaming ? (
          <RenamePageDialog
            page={renaming}
            onClose={() => {
              setRenaming(null);
            }}
          />
        ) : null}
      </DialogContainer>
    </View>
  );
}
