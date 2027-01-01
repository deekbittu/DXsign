// The "Then" part of a link: where it goes or what it does. Destinations are the page's
// other screens (top-level frames); "Scroll to" lists layers on the same screen; "Open
// link" takes a web address, checked when the field is left.
import { TextField } from '@adobe/react-spectrum';
import { useState } from 'react';
import type { DxhDocument } from '../../document/documentModel';
import type { NodeId } from '../../document/nodes/nodeTypes';
import {
  actionOfType,
  isValidLinkUrl,
  linkableFrames,
  scrollTargets,
} from '../../prototype/model/reactionEdits';
import { ACTION_TYPES, type Action, type ActionType } from '../../prototype/model/reactionTypes';
import { messages } from '../messages';
import { Note, PickerProp } from '../properties/fields';

const text = messages.prototype;
const NEEDS_FRAME: readonly ActionType[] = ['navigate', 'open-overlay', 'swap-overlay'];

interface ActionFieldsProps {
  readonly document: DxhDocument;
  readonly pageId: string;
  readonly fromId: NodeId;
  readonly action: Action;
  readonly onChange: (action: Action) => void;
}

function namesOf(document: DxhDocument, ids: readonly NodeId[]): Record<NodeId, string> {
  return Object.fromEntries(ids.map((id) => [id, document.nodes[id]?.name ?? id]));
}

/** Actions that have something to point at, plus the current one. */
function availableActions(frames: readonly NodeId[], targets: readonly NodeId[], current: Action) {
  const options: Partial<Record<ActionType, string>> = {};
  for (const type of ACTION_TYPES) {
    const missing =
      (NEEDS_FRAME.includes(type) && frames.length === 0) ||
      (type === 'scroll-to' && targets.length === 0);
    if (!missing || type === current.type) options[type] = text.actions[type];
  }
  return options as Record<ActionType, string>;
}

function UrlField({ url, onChange }: { url: string; onChange: (url: string) => void }) {
  const [draft, setDraft] = useState(url);
  const [isInvalid, setInvalid] = useState(false);
  return (
    <TextField
      label={text.urlLabel}
      width="100%"
      value={draft}
      {...(isInvalid ? { validationState: 'invalid' as const } : {})}
      errorMessage={text.urlInvalid}
      onChange={(next) => {
        setDraft(next);
        if (isInvalid && isValidLinkUrl(next)) setInvalid(false);
      }}
      onBlur={() => {
        const valid = isValidLinkUrl(draft.trim());
        setInvalid(!valid);
        if (valid) onChange(draft.trim());
      }}
    />
  );
}

export function ActionFields({ document, pageId, fromId, action, onChange }: ActionFieldsProps) {
  const frames = linkableFrames(document, pageId, fromId);
  const targets = scrollTargets(document, fromId);
  const options = availableActions(frames, targets, action);
  const destinationIds = action.type === 'scroll-to' ? targets : frames;
  return (
    <>
      <PickerProp
        label={text.actionLabel}
        value={action.type}
        options={options}
        onChange={(type) => {
          const next = actionOfType(type, action, { document, pageId, fromId });
          if (next) onChange(next);
        }}
      />
      {'destinationId' in action ? (
        <PickerProp
          label={action.type === 'scroll-to' ? text.scrollTargetLabel : text.destinationLabel}
          value={action.destinationId}
          options={namesOf(document, destinationIds)}
          onChange={(destinationId) => {
            onChange({ ...action, destinationId });
          }}
        />
      ) : null}
      {action.type === 'open-url' ? (
        <UrlField
          url={action.url}
          onChange={(url) => {
            onChange({ type: 'open-url', url });
          }}
        />
      ) : null}
      {frames.length === 0 ? <Note>{text.noDestination}</Note> : null}
    </>
  );
}
