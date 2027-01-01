// One read-only value in the Inspect panel: its name on the left and the value, in the
// code font, on the right.
import { Flex, Text } from '@adobe/react-spectrum';

interface ValueRowProps {
  readonly label: string;
  readonly value: string;
}

export function ValueRow({ label, value }: ValueRowProps) {
  return (
    <Flex justifyContent="space-between" alignItems="center" gap="size-100">
      <Text UNSAFE_style={{ color: 'var(--spectrum-global-color-gray-700)' }}>{label}</Text>
      <Text
        UNSAFE_style={{ fontFamily: 'var(--spectrum-global-font-family-code)' }}
        data-testid="inspect-value"
      >
        {value}
      </Text>
    </Flex>
  );
}
