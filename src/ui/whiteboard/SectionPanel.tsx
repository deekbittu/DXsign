// Properties of selected sections: the title (the section's name) and the background
// color.
import { ColorSwatch, ColorSwatchPicker, TextField } from '@adobe/react-spectrum';
import { useState } from 'react';
import { solidPaint } from '../../document/nodes/createNode';
import type { FrameNode } from '../../document/nodes/nodeTypes';
import { SOFT_COLORS } from '../../whiteboard/model/boardTypes';
import { DEFAULT_SECTION_COLOR, SECTION_OPACITY } from '../../whiteboard/sections/sections';
import { messages } from '../messages';
import { PropertySection } from '../properties/fields';
import { commitChange } from '../properties/selectionEdits';

const text = messages.whiteboard;

function TitleField({ title }: { readonly title: string }) {
  const [draft, setDraft] = useState(title);
  const save = () => {
    const name = draft.trim();
    if (name !== '' && name !== title)
      commitChange(messages.commands.renameSection, () => ({ name }));
  };
  return (
    <TextField
      label={text.sectionTitle}
      value={draft}
      width="100%"
      onChange={setDraft}
      onBlur={save}
      onKeyDown={(event) => {
        if (event.key === 'Enter') save();
      }}
    />
  );
}

function setColor(color: string) {
  commitChange(messages.commands.changeSectionColor, (node) =>
    node.type === 'frame' && node.section
      ? { fills: [solidPaint(color, SECTION_OPACITY)], section: { color } }
      : null,
  );
}

export function SectionPanel({ sections }: { readonly sections: readonly FrameNode[] }) {
  const names = new Set(sections.map((section) => section.name));
  const title = names.size === 1 ? (sections[0]?.name ?? '') : '';
  const color = sections[0]?.section?.color ?? DEFAULT_SECTION_COLOR;
  return (
    <PropertySection title={text.sectionSection}>
      <TitleField key={title} title={title} />
      <ColorSwatchPicker
        aria-label={text.fillLabel}
        value={color}
        size="S"
        density="compact"
        rounding="default"
        onChange={(picked) => {
          setColor(picked.toString('hex').toLowerCase());
        }}
      >
        {SOFT_COLORS.map((each) => (
          <ColorSwatch key={each} color={each} />
        ))}
      </ColorSwatchPicker>
    </PropertySection>
  );
}
