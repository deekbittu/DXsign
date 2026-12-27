// A titled group in the Assets panel, with an optional row of buttons and a note when it
// is empty.
import { Flex, Heading, Text, View } from '@adobe/react-spectrum';
import type { ReactNode } from 'react';

interface LibraryGroupProps {
  readonly title: string;
  readonly empty: string | null;
  readonly actions?: ReactNode;
  readonly children?: ReactNode;
}

export function LibraryGroup({ title, empty, actions, children }: LibraryGroupProps) {
  return (
    <View paddingX="size-150" paddingY="size-100" borderBottomWidth="thin" borderColor="default">
      <Heading
        level={3}
        margin={0}
        UNSAFE_style={{ fontSize: 'var(--spectrum-global-dimension-font-size-75)' }}
      >
        {title}
      </Heading>
      <Flex direction="column" gap="size-50" marginTop="size-100">
        {empty ? (
          <Text UNSAFE_style={{ color: 'var(--spectrum-global-color-gray-700)' }}>{empty}</Text>
        ) : null}
        {children}
        {actions ? (
          <Flex gap="size-100" wrap>
            {actions}
          </Flex>
        ) : null}
      </Flex>
    </View>
  );
}
