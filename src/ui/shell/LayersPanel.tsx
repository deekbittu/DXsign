// Left panel: the pages list, then either the layers of the current page as a tree (with
// an empty state while the page has none, and a Ready for dev filter while the page has
// marked frames) or the Assets panel.
import { Flex, View } from '@adobe/react-spectrum';
import { useState } from 'react';
import { selectDocument, useDocumentStore } from '../../document/documentStore';
import { useEditorStore } from '../../editor/editorStore';
import { currentPageId } from '../../editor/tools/editorContext';
import { EmptyState } from '../empty/EmptyState';
import { LayersIllustration } from '../empty/illustrations';
import { LayerTree } from '../layers/LayerTree';
import { PagesSection } from '../layers/PagesSection';
import { ReadyFilter, usePageHasReadyFrames } from '../layers/ReadyFilter';
import { AssetsPanel } from '../library/AssetsPanel';
import { ChoiceGroup } from '../properties/ChoiceGroup';
import { messages } from '../messages';
import { useIsBoard } from '../../whiteboard/editing/boardMode';

const TABS = { layers: messages.library.layersTab, assets: messages.library.assetsTab };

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
  const hasReady = usePageHasReadyFrames();
  const isBoard = useIsBoard();
  const [tab, setTab] = useState<keyof typeof TABS>('layers');
  return (
    <View gridArea="layers" backgroundColor="gray-75" borderEndWidth="thin" borderColor="default">
      <Flex direction="column" height="100%">
        <PagesSection />
        <View marginStart="size-100" marginY="size-50">
          <ChoiceGroup
            label={messages.library.title}
            value={tab}
            choices={TABS}
            onChange={setTab}
          />
        </View>
        {tab === 'assets' ? <AssetsPanel /> : null}
        {tab === 'layers' && hasReady ? <ReadyFilter /> : null}
        <View flex={1} minHeight={0} paddingX="size-50" isHidden={tab === 'assets'}>
          {hasLayers ? (
            <LayerTree />
          ) : (
            <EmptyState
              illustration={<LayersIllustration />}
              title={messages.emptyStates.layers.title}
              next={
                isBoard ? messages.emptyStates.layers.boardHint : messages.emptyStates.layers.hint
              }
            />
          )}
        </View>
      </Flex>
    </View>
  );
}
