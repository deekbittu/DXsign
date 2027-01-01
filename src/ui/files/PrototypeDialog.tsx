// The Export HTML prototype dialog (File menu): pick the frames, check or import the
// sample data the lists show, then save the prototype as one offline HTML file.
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
import { exportHtmlPrototype } from '../../inspect/htmlPrototype/prototypeExport';
import { messages } from '../messages';
import { FrameChoiceFields, useExportFrames } from './FrameChoiceFields';
import { SampleDataFields } from './SampleDataFields';

const text = messages.htmlPrototype;

interface PrototypeDialogState {
  isOpen: boolean;
  setOpen: (isOpen: boolean) => void;
}

export const usePrototypeDialogStore = create<PrototypeDialogState>()((set) => ({
  isOpen: false,
  setOpen: (isOpen) => {
    set({ isOpen });
  },
}));

function PrototypeContent({ onClose }: { readonly onClose: () => void }) {
  const { document, choice, setChoice, frameIds } = useExportFrames();
  const [exporting, setExporting] = useState(false);
  const run = async () => {
    setExporting(true);
    const saved = await exportHtmlPrototype(document, frameIds);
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
            <Text>{text.count(frameIds.length)}</Text>
            <SampleDataFields document={document} frameIds={frameIds} />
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

export function PrototypeDialog() {
  const isOpen = usePrototypeDialogStore((state) => state.isOpen);
  const close = () => {
    usePrototypeDialogStore.getState().setOpen(false);
  };
  return (
    <DialogContainer onDismiss={close}>
      {isOpen && <PrototypeContent onClose={close} />}
    </DialogContainer>
  );
}
