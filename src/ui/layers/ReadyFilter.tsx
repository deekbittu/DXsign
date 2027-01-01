// The "Show only ready for dev" switch above the layer tree. It appears only while the
// page has frames marked ready for dev; with none left, the full list comes back.
import { Switch, View } from '@adobe/react-spectrum';
import { selectDocument, useDocumentStore } from '../../document/documentStore';
import { useEditorStore } from '../../editor/editorStore';
import { currentPageId } from '../../editor/tools/editorContext';
import { readyFrameIds } from '../../inspect/readyForDev/readyCommands';
import { useReadyFilterStore } from '../../inspect/readyForDev/readyFilter';
import { messages } from '../messages';

/** True while the current page has frames marked ready for dev. */
export function usePageHasReadyFrames(): boolean {
  useEditorStore((state) => state.currentPageId);
  return useDocumentStore(
    (state) => readyFrameIds(selectDocument(state), currentPageId()).length > 0,
  );
}

export function ReadyFilter() {
  const readyOnly = useReadyFilterStore((state) => state.readyOnly);
  return (
    <View paddingX="size-100">
      <Switch
        isEmphasized
        isSelected={readyOnly}
        onChange={(selected) => {
          useReadyFilterStore.getState().setReadyOnly(selected);
        }}
      >
        {messages.layerTree.readyOnly}
      </Switch>
    </View>
  );
}
