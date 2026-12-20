// An InlineAlert for a problem inside one panel or form: what happened, how to fix it,
// whether work is safe, the action buttons, the code and the technical details.
import type { ReactNode } from 'react';
import { ButtonGroup, Content, Flex, Heading, InlineAlert, Text } from '@adobe/react-spectrum';
import type { ProblemText } from '../messages';
import { ProblemCode, ProblemDetails } from './ProblemDetails';

interface ProblemAlertProps {
  text: ProblemText;
  details?: string;
  /** Verb-first buttons that fix the problem, such as "Reload DXH Studio". */
  actions?: ReactNode;
}

export function ProblemAlert({ text, details, actions }: ProblemAlertProps) {
  return (
    <InlineAlert variant="negative">
      <Heading>{text.what}</Heading>
      <Content>
        <Flex direction="column" gap="size-100">
          <Text>{text.fix}</Text>
          <Text>{text.workSafety}</Text>
          {actions ? <ButtonGroup>{actions}</ButtonGroup> : null}
          <ProblemCode code={text.code} />
          {details ? <ProblemDetails details={details} /> : null}
        </Flex>
      </Content>
    </InlineAlert>
  );
}
