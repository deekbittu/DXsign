// Explains why a file couldn't be opened: what happened, where in the file, how to fix
// it, that current work is safe, the code, and technical details on request.
import {
  Button,
  ButtonGroup,
  Content,
  Dialog,
  Divider,
  Flex,
  Heading,
  Text,
} from '@adobe/react-spectrum';
import { ProblemCode, ProblemDetails } from '../feedback/ProblemDetails';
import { messages, type ProblemKey } from '../messages';
import { openDesign } from './fileCommands';

interface OpenProblemDialogProps {
  fileName: string;
  problemKey: ProblemKey;
  where: string;
  details: string;
  close: () => void;
}

export function OpenProblemDialog({
  fileName,
  problemKey,
  where,
  details,
  close,
}: OpenProblemDialogProps) {
  const text = messages.errors[problemKey];
  return (
    <Dialog>
      <Heading>{text.what}</Heading>
      <Divider />
      <Content>
        <Flex direction="column" gap="size-100">
          <Text UNSAFE_style={{ fontWeight: 600 }}>{fileName}</Text>
          {where ? <Text>{where}</Text> : null}
          <Text>{text.fix}</Text>
          <Text>{text.workSafety}</Text>
          <ProblemCode code={text.code} />
          <ProblemDetails details={details} />
        </Flex>
      </Content>
      <ButtonGroup>
        <Button variant="secondary" onPress={close}>
          {messages.files.keepCurrentWork}
        </Button>
        <Button
          variant="accent"
          autoFocus
          onPress={() => {
            close();
            void openDesign();
          }}
        >
          {messages.files.chooseAnotherFile}
        </Button>
      </ButtonGroup>
    </Dialog>
  );
}
