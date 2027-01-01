// The Export as React project dialog (File menu): pick all frames on the page or only
// the frames marked ready for dev, then export them as one project zip.
import {
  Button,
  ButtonGroup,
  Content,
  Dialog,
  DialogContainer,
  Divider,
  Flex,
  Heading,
  Radio,
  RadioGroup,
  Text,
} from '@adobe/react-spectrum';
import { useState } from 'react';
import { create } from 'zustand';
import { selectDocument, useDocumentStore } from '../../document/documentStore';
import { useEditorStore } from '../../editor/editorStore';
import {
  exportReactProject,
  framesToExport,
  type FrameChoice,
} from '../../inspect/reactExport/projectExport';
import { EmptyState } from '../empty/EmptyState';
import { LayersIllustration } from '../empty/illustrations';
import { messages } from '../messages';

const text = messages.reactExport;

interface ExportProjectDialogState {
  isOpen: boolean;
  setOpen: (isOpen: boolean) => void;
}

export const useExportProjectDialogStore = create<ExportProjectDialogState>()((set) => ({
  isOpen: false,
  setOpen: (isOpen) => {
    set({ isOpen });
  },
}));

function isFrameChoice(value: string): value is FrameChoice {
  return value === 'all' || value === 'ready';
}

interface FrameChoiceProps {
  readonly choice: FrameChoice;
  readonly count: number;
  readonly onChange: (choice: FrameChoice) => void;
}

function FrameChoiceFields({ choice, count, onChange }: FrameChoiceProps) {
  return (
    <Flex direction="column" gap="size-200">
      <Text>{text.intro}</Text>
      <RadioGroup
        label={text.frames}
        value={choice}
        onChange={(value) => {
          if (isFrameChoice(value)) onChange(value);
        }}
      >
        <Radio value="all">{text.frameChoices.all}</Radio>
        <Radio value="ready">{text.frameChoices.ready}</Radio>
      </RadioGroup>
      {count === 0 ? (
        <EmptyState
          illustration={<LayersIllustration />}
          title={messages.emptyStates.reactExport.title}
          next={messages.emptyStates.reactExport.hint}
        />
      ) : (
        <Text>
          {text.count(count)} {text.runHint}
        </Text>
      )}
    </Flex>
  );
}

function ExportProjectContent({ onClose }: { readonly onClose: () => void }) {
  const document = useDocumentStore(selectDocument);
  const pageId = useEditorStore((state) => state.currentPageId) ?? document.pages[0]?.id ?? '';
  const [choice, setChoice] = useState<FrameChoice>('all');
  const [exporting, setExporting] = useState(false);
  const frameIds = framesToExport(document, pageId, choice);
  const run = async () => {
    setExporting(true);
    const saved = await exportReactProject(document, frameIds);
    setExporting(false);
    if (saved) onClose();
  };
  return (
    <Dialog size="M">
      <Heading>{text.heading}</Heading>
      <Divider />
      <Content>
        <FrameChoiceFields choice={choice} count={frameIds.length} onChange={setChoice} />
      </Content>
      <ButtonGroup>
        <Button variant="secondary" onPress={onClose}>
          {text.cancel}
        </Button>
        <Button
          variant="accent"
          isPending={exporting}
          isDisabled={frameIds.length === 0}
          onPress={() => void run()}
        >
          {exporting ? text.exporting : text.export}
        </Button>
      </ButtonGroup>
    </Dialog>
  );
}

export function ExportProjectDialog() {
  const isOpen = useExportProjectDialogStore((state) => state.isOpen);
  const close = () => {
    useExportProjectDialogStore.getState().setOpen(false);
  };
  return (
    <DialogContainer onDismiss={close}>
      {isOpen && <ExportProjectContent onClose={close} />}
    </DialogContainer>
  );
}
