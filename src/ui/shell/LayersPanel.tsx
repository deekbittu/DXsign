// Left panel: the layers on the current page. Shows an empty state until layers exist.
import { View } from '@adobe/react-spectrum';
import { selectDocument, useDocumentStore } from '../../document/documentStore';
import { EmptyState } from '../empty/EmptyState';
import { LayersIllustration } from '../empty/illustrations';
import { messages } from '../messages';
import { PanelHeader } from './PanelHeader';

export function LayersPanel() {
  const firstPage = useDocumentStore((state) => selectDocument(state).pages[0]);
  const hasLayers = (firstPage?.childIds.length ?? 0) > 0;
  return (
    <View
      gridArea="layers"
      backgroundColor="gray-75"
      borderEndWidth="thin"
      borderColor="default"
      overflow="auto"
    >
      <PanelHeader title={firstPage?.name ?? messages.shell.layersTitle} />
      {hasLayers ? null : (
        <EmptyState
          illustration={<LayersIllustration />}
          title={messages.emptyStates.layers.title}
          next={messages.emptyStates.layers.hint}
        />
      )}
    </View>
  );
}
