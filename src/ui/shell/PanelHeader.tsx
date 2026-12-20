// The small title at the top of a side panel.
import { Heading, View } from '@adobe/react-spectrum';

export function PanelHeader({ title }: { title: string }) {
  return (
    <View paddingX="size-150" paddingY="size-100" borderBottomWidth="thin" borderColor="default">
      <Heading
        level={2}
        margin={0}
        UNSAFE_style={{ fontSize: 'var(--spectrum-global-dimension-font-size-100)' }}
      >
        {title}
      </Heading>
    </View>
  );
}
