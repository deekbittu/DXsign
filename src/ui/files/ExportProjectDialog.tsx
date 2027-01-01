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
  Text,
} from '@adobe/react-spectrum';
import { useState } from 'react';
import { create } from 'zustand';
import { exportReactProject } from '../../inspect/reactExport/projectExport';
import { messages } from '../messages';
import { FrameChoiceFields, useExportFrames } from './FrameChoiceFields';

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

function ExportProjectContent({ onClose }: { readonly onClose: () => void }) {
  const { document, choice, setChoice, frameIds } = useExportFrames();
  const [exporting, setExporting] = useState(false);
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
        <Flex direction="column" gap="size-200">
          <Text>{text.intro}</Text>
          <FrameChoiceFields choice={choice} count={frameIds.length} onChange={setChoice}>
            <Text>
              {text.count(frameIds.length)} {text.runHint}
            </Text>
          </FrameChoiceFields>
        </Flex>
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
