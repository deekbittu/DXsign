// Stamp pickers: for selected stamps, which stamp they are and who stamped; while the
// stamp tool is on with nothing selected, which stamp the next click puts down.
import { Picker, Item } from '@adobe/react-spectrum';
import type { Key } from 'react';
import { editCommand } from '../../document/commands/editCommand';
import type { FrameNode } from '../../document/nodes/nodeTypes';
import { useBoardStore } from '../../whiteboard/editing/boardStore';
import { STAMP_KINDS, type StampKind } from '../../whiteboard/model/boardTypes';
import { withStampKind } from '../../whiteboard/stamps/stamps';
import { messages } from '../messages';
import { Note, PropertySection } from '../properties/fields';
import { commitCommand } from '../properties/selectionEdits';

const text = messages.whiteboard;

function isStampKind(key: Key | null): key is StampKind {
  return STAMP_KINDS.some((kind) => kind === key);
}

function StampPicker(props: {
  readonly value: StampKind | null;
  readonly onPick: (kind: StampKind) => void;
}) {
  return (
    <Picker
      label={text.stampLabel}
      width="100%"
      selectedKey={props.value}
      onSelectionChange={(key) => {
        if (isStampKind(key)) props.onPick(key);
      }}
    >
      {STAMP_KINDS.map((kind) => (
        <Item key={kind}>{text.stampNames[kind]}</Item>
      ))}
    </Picker>
  );
}

function setKind(stamps: readonly FrameNode[], kind: StampKind) {
  useBoardStore.getState().setStampKind(kind);
  commitCommand(
    editCommand(messages.commands.changeStamp, (document) =>
      stamps.reduce((next, stamp) => withStampKind(next, stamp, kind), document),
    ),
  );
}

export function StampPanel({ stamps }: { readonly stamps: readonly FrameNode[] }) {
  const kinds = new Set(stamps.map((stamp) => stamp.stamp?.kind));
  const [kind] = [...kinds];
  const authors = new Set(stamps.map((stamp) => stamp.stamp?.author));
  const [author] = [...authors];
  return (
    <PropertySection title={text.stampSection}>
      <StampPicker
        value={kinds.size === 1 && kind ? kind : null}
        onPick={(next) => {
          setKind(stamps, next);
        }}
      />
      {authors.size === 1 && author ? <Note>{text.stampedBy(author)}</Note> : null}
    </PropertySection>
  );
}

/** The stamp tool's panel: which stamp to put down next. */
export function StampToolPanel() {
  const stampKind = useBoardStore((state) => state.stampKind);
  const setStampKind = useBoardStore((state) => state.setStampKind);
  return (
    <PropertySection title={text.stampSection}>
      <StampPicker value={stampKind} onPick={setStampKind} />
      <Note>{text.stampHint}</Note>
    </PropertySection>
  );
}
