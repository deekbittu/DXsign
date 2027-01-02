// The Templates dialog: the four board templates, each with what it is for and a button
// that adds it in the middle of the view. Opened from the empty board and File menu.
import {
  Button,
  ButtonGroup,
  Content,
  Dialog,
  DialogContainer,
  Divider,
  Flex,
  Heading,
  Text,
  View,
} from '@adobe/react-spectrum';
import { create } from 'zustand';
import { insertTemplate } from '../../whiteboard/templates/insertTemplate';
import { TEMPLATE_IDS, type TemplateId } from '../../whiteboard/templates/templates';
import { messages } from '../messages';

const text = messages.whiteboard.templates;

interface TemplatesDialogState {
  isOpen: boolean;
  setOpen: (isOpen: boolean) => void;
}

export const useTemplatesDialogStore = create<TemplatesDialogState>()((set) => ({
  isOpen: false,
  setOpen: (isOpen) => {
    set({ isOpen });
  },
}));

function TemplateCard({ id, onClose }: { readonly id: TemplateId; readonly onClose: () => void }) {
  const template = text[id];
  return (
    <View borderWidth="thin" borderColor="default" borderRadius="medium" padding="size-200">
      <Flex direction="column" gap="size-100" height="100%">
        <Heading level={3} margin={0}>
          {template.name}
        </Heading>
        <Text flexGrow={1}>{template.about}</Text>
        <Button
          variant="primary"
          alignSelf="start"
          onPress={() => {
            onClose();
            insertTemplate(id);
          }}
        >
          {text.insert(template.name)}
        </Button>
      </Flex>
    </View>
  );
}

function TemplatesContent({ onClose }: { readonly onClose: () => void }) {
  return (
    <Dialog size="L">
      <Heading>{text.title}</Heading>
      <Divider />
      <Content>
        <Flex wrap gap="size-200">
          {TEMPLATE_IDS.map((id) => (
            <View key={id} flexBasis="calc(50% - 8px)" flexGrow={1}>
              <TemplateCard id={id} onClose={onClose} />
            </View>
          ))}
        </Flex>
      </Content>
      <ButtonGroup>
        <Button variant="secondary" onPress={onClose}>
          {text.close}
        </Button>
      </ButtonGroup>
    </Dialog>
  );
}

export function TemplatesDialog() {
  const isOpen = useTemplatesDialogStore((state) => state.isOpen);
  const close = () => {
    useTemplatesDialogStore.getState().setOpen(false);
  };
  return (
    <DialogContainer onDismiss={close}>
      {isOpen && <TemplatesContent onClose={close} />}
    </DialogContainer>
  );
}
