// The Assets panel (left side, next to Layers): components to insert, styles and
// variables of this design.
import { View } from '@adobe/react-spectrum';
import { ComponentsList } from './ComponentsList';
import { StylesList } from './StylesList';
import { VariablesTable } from './VariablesTable';

export function AssetsPanel() {
  return (
    <View flex={1} minHeight={0} overflow="auto">
      <ComponentsList />
      <StylesList />
      <VariablesTable />
    </View>
  );
}
