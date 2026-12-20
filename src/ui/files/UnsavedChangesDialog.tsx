// Asks what to do with unsaved changes before the open document is replaced or closed.
import {
  Button,
  ButtonGroup,
  Content,
  Dialog,
  Divider,
  Heading,
  Text,
} from '@adobe/react-spectrum';
import { messages } from '../messages';
import { saveDesign } from './fileCommands';

interface UnsavedChangesDialogProps {
  documentName: string;
  proceed: () => Promise<void>;
  discard: () => Promise<void>;
  close: () => void;
}

export function UnsavedChangesDialog({
  documentName,
  proceed,
  discard,
  close,
}: UnsavedChangesDialogProps) {
  const text = messages.files.unsavedDialog;
  async function saveThenProceed() {
    close();
    if (await saveDesign()) await proceed();
  }
  async function proceedWithoutSaving() {
    close();
    await discard();
  }
  return (
    <Dialog>
      <Heading>{text.title}</Heading>
      <Divider />
      <Content>
        <Text>{text.body(documentName)}</Text>
      </Content>
      <ButtonGroup>
        <Button variant="secondary" onPress={close}>
          {text.cancel}
        </Button>
        <Button variant="secondary" onPress={() => void proceedWithoutSaving()}>
          {text.discard}
        </Button>
        <Button variant="accent" onPress={() => void saveThenProceed()} autoFocus>
          {text.save}
        </Button>
      </ButtonGroup>
    </Dialog>
  );
}
