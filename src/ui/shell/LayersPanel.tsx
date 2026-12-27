// Left panel: the pages list, then the layers of the current page as a tree. Shows an
// empty state while the page has no layers.
import { Flex, Heading, View } from '@adobe/react-spectrum';
import { selectDocument, useDocumentStore } from '../../document/documentStore';
import { useEditorStore } from '../../editor/editorStore';
import { currentPageId } from '../../editor/tools/editorContext';
import { EmptyState } from '../empty/EmptyState';
import { LayersIllustration } from '../empty/illustrations';
import { LayerTree } from '../layers/LayerTree';
import { PagesSection } from '../layers/PagesSection';
import { messages } from '../messages';

function usePageHasLayers(): boolean {
  useEditorStore((state) => state.currentPageId);
  return useDocumentStore((state) => {
    const document = selectDocument(state);
    const pageId = currentPageId();
    return (document.pages.find((page) => page.id === pageId)?.childIds.length ?? 0) > 0;
  });
}

export function LayersPanel() {
  const hasLayers = usePageHasLayers();
  return (
    <View gridArea="layers" backgroundColor="gray-75" borderEndWidth="thin" borderColor="default">
      <Flex direction="column" height="100%">
        <PagesSection />
        <Heading
          level={2}
          margin={0}
          marginStart="size-150"
          marginY="size-100"
          UNSAFE_className="dxh-panel-title"
        >
          {messages.shell.layersTitle}
        </Heading>
        <View flex={1} minHeight={0} paddingX="size-50">
          {hasLayers ? (
            <LayerTree />
          ) : (
            <EmptyState
              illustration={<LayersIllustration />}
              title={messages.emptyStates.layers.title}
              next={messages.emptyStates.layers.hint}
            />
          )}
        </View>
      </Flex>
    </View>
  );
}
