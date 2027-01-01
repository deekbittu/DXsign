// The frame choice shared by the export dialogs: all frames on the page, or only frames
// marked ready for dev. Shows the empty state when the choice has no frames, otherwise
// the dialog's own summary (children).
import { Radio, RadioGroup } from '@adobe/react-spectrum';
import { useState, type ReactNode } from 'react';
import { selectDocument, useDocumentStore } from '../../document/documentStore';
import { useEditorStore } from '../../editor/editorStore';
import { framesToExport, type FrameChoice } from '../../inspect/reactExport/projectExport';
import { EmptyState } from '../empty/EmptyState';
import { LayersIllustration } from '../empty/illustrations';
import { messages } from '../messages';

const text = messages.reactExport;

/** The open design, the frame choice and the frames it picks on the current page. */
export function useExportFrames() {
  const document = useDocumentStore(selectDocument);
  const pageId = useEditorStore((state) => state.currentPageId) ?? document.pages[0]?.id ?? '';
  const [choice, setChoice] = useState<FrameChoice>('all');
  return { document, choice, setChoice, frameIds: framesToExport(document, pageId, choice) };
}

function isFrameChoice(value: string): value is FrameChoice {
  return value === 'all' || value === 'ready';
}

interface FrameChoiceProps {
  readonly choice: FrameChoice;
  readonly count: number;
  readonly onChange: (choice: FrameChoice) => void;
  readonly children: ReactNode;
}

export function FrameChoiceFields({ choice, count, onChange, children }: FrameChoiceProps) {
  return (
    <>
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
        children
      )}
    </>
  );
}
