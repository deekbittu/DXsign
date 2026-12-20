// Right panel: properties of the selected layers. Shows an empty state when nothing is selected.
import { View } from '@adobe/react-spectrum';
import { EmptyState } from '../empty/EmptyState';
import { SelectionIllustration } from '../empty/illustrations';
import { messages } from '../messages';
import { PanelHeader } from './PanelHeader';

export function PropertiesPanel() {
  return (
    <View
      gridArea="properties"
      backgroundColor="gray-75"
      borderStartWidth="thin"
      borderColor="default"
      overflow="auto"
    >
      <PanelHeader title={messages.shell.propertiesTitle} />
      <EmptyState
        illustration={<SelectionIllustration />}
        title={messages.emptyStates.properties.title}
        next={messages.emptyStates.properties.hint}
      />
    </View>
  );
}
