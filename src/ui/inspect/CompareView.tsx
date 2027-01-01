// The Compare view: a full-window dialog that shows one frame from two versions (or the
// current design, or another .dxh file) side by side or overlaid with a slider, next to a
// list of what changed.
import {
  ActionButton,
  Button,
  ButtonGroup,
  Content,
  Dialog,
  DialogContainer,
  Divider,
  Flex,
  Heading,
  Slider,
  View,
} from '@adobe/react-spectrum';
import { useMemo } from 'react';
import { selectDocument, useDocumentStore } from '../../document/documentStore';
import { matchingFrameId } from '../../inspect/versions/changeList';
import {
  sourceDocument,
  topLevelFrames,
  versionDocument,
} from '../../inspect/versions/compareSources';
import {
  closeCompare,
  CURRENT_SOURCE,
  FILE_SOURCE,
  updateCompare,
  useCompareStore,
  type CompareMode,
} from '../../inspect/versions/compareStore';
import { useVersionStore } from '../../inspect/versions/versionStore';
import { messages } from '../messages';
import { ChoiceGroup } from '../properties/ChoiceGroup';
import { PickerProp } from '../properties/fields';
import { ChangeListView } from './ChangeListView';
import { CompareImages, type CompareSide } from './CompareImages';
import { openCompareFile } from './compareFile';
import { formatMarkedDate } from './ReadyForDevSection';

const text = messages.inspect.compare;

function useSourceOptions(): Record<string, string> {
  const versions = useVersionStore((state) => state.versions);
  const otherFile = useCompareStore((state) => state.otherFile);
  const options: Record<string, string> = { [CURRENT_SOURCE]: text.current };
  if (otherFile) options[FILE_SOURCE] = text.otherFile(otherFile.name);
  for (const version of versions) {
    if (versionDocument(version)) {
      options[version.id] = `${version.name} (${formatMarkedDate(version.savedAt)})`;
    }
  }
  return options;
}

/** The two documents and frames being compared. */
function useCompareSides(): { before: CompareSide; after: CompareSide; frameName: string } {
  const current = useDocumentStore(selectDocument);
  const versions = useVersionStore((state) => state.versions);
  const { before, after, frameId, otherFile } = useCompareStore();
  return useMemo(() => {
    const afterDocument = sourceDocument(after, current, versions, otherFile);
    const beforeDocument = sourceDocument(before, current, versions, otherFile);
    const afterFrame = afterDocument && frameId && afterDocument.nodes[frameId] ? frameId : null;
    const beforeFrame =
      beforeDocument && afterDocument && afterFrame
        ? matchingFrameId(beforeDocument, afterDocument, afterFrame)
        : null;
    return {
      before: { document: beforeDocument, frameId: beforeFrame },
      after: { document: afterDocument, frameId: afterFrame },
      frameName: (afterFrame && afterDocument?.nodes[afterFrame]?.name) || '',
    };
  }, [before, after, frameId, otherFile, current, versions]);
}

function SourcePickers({ frames }: { readonly frames: Record<string, string> }) {
  const options = useSourceOptions();
  const { before, after, frameId } = useCompareStore();
  return (
    <Flex gap="size-150" wrap alignItems="end">
      <View width="size-3600">
        <PickerProp
          label={text.before}
          value={before}
          options={options}
          onChange={(key) => {
            updateCompare({ before: key });
          }}
        />
      </View>
      <View width="size-3600">
        <PickerProp
          label={text.after}
          value={after}
          options={options}
          onChange={(key) => {
            updateCompare({ after: key });
          }}
        />
      </View>
      <View width="size-3000">
        <PickerProp
          label={text.frame}
          value={frameId}
          options={frames}
          onChange={(key) => {
            updateCompare({ frameId: key });
          }}
        />
      </View>
      <ActionButton onPress={() => void openCompareFile()}>{text.openFile}</ActionButton>
    </Flex>
  );
}

function ViewControls() {
  const { mode, reveal } = useCompareStore();
  return (
    <Flex gap="size-200" alignItems="center" wrap>
      <ChoiceGroup<CompareMode>
        label={text.mode}
        value={mode}
        choices={text.modes}
        onChange={(next) => {
          updateCompare({ mode: next });
        }}
      />
      {mode === 'overlay' ? (
        <Slider
          label={text.slider}
          value={reveal}
          width="size-3600"
          onChange={(value) => {
            updateCompare({ reveal: value });
          }}
        />
      ) : null}
    </Flex>
  );
}

function CompareDialog() {
  const sides = useCompareSides();
  const { mode, reveal } = useCompareStore();
  const frames = sides.after.document ? topLevelFrames(sides.after.document) : {};
  return (
    <Dialog>
      <Heading>{text.title}</Heading>
      <Divider />
      <Content>
        <Flex direction="column" gap="size-200" height="100%">
          <SourcePickers frames={frames} />
          <ViewControls />
          <div className="dxh-compare-body">
            <CompareImages {...sides} mode={mode} reveal={reveal} />
            <section className="dxh-compare-list" aria-label={text.changesHeading}>
              <Heading level={3}>{text.changesHeading}</Heading>
              <ChangeListView before={sides.before} after={sides.after} />
            </section>
          </div>
        </Flex>
      </Content>
      <ButtonGroup>
        <Button variant="secondary" onPress={closeCompare}>
          {text.close}
        </Button>
      </ButtonGroup>
    </Dialog>
  );
}

export function CompareView() {
  const isOpen = useCompareStore((state) => state.isOpen);
  return (
    <DialogContainer type="fullscreenTakeover" onDismiss={closeCompare}>
      {isOpen ? <CompareDialog /> : null}
    </DialogContainer>
  );
}
