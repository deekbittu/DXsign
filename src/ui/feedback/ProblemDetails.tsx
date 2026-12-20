// The collapsible "Show details" section with technical details and the error code.
// Technical text only ever appears here, never as the main message.
import { Disclosure, DisclosurePanel, DisclosureTitle, Text, View } from '@adobe/react-spectrum';
import { messages } from '../messages';

export function ProblemCode({ code }: { code: string }) {
  return (
    <Text UNSAFE_style={{ fontSize: 'var(--spectrum-global-dimension-font-size-75)' }}>
      {messages.problems.codeLabel}: {code}
    </Text>
  );
}

export function ProblemDetails({ details }: { details: string }) {
  return (
    <Disclosure isQuiet>
      <DisclosureTitle>{messages.problems.showDetails}</DisclosureTitle>
      <DisclosurePanel>
        <View
          elementType="pre"
          UNSAFE_style={{
            whiteSpace: 'pre-wrap',
            fontFamily: 'var(--spectrum-global-font-family-code)',
            margin: 0,
          }}
        >
          {details}
        </View>
      </DisclosurePanel>
    </Disclosure>
  );
}
