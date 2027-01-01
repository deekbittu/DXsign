// Overlay settings for a link that opens or swaps an overlay. They are saved on the
// overlay frame itself, so every link that opens that frame shows it the same way.
import { Checkbox, Grid } from '@adobe/react-spectrum';
import type { FrameNode } from '../../document/nodes/nodeTypes';
import { updateNodesCommand } from '../../document/commands/updateNodes';
import { runCommand } from '../../editor/tools/editorContext';
import type { OverlaySettings } from '../../prototype/model/reactionTypes';
import { messages } from '../messages';
import { Note, NumberProp, PickerProp, PropertySection } from '../properties/fields';

const text = messages.prototype;

/** How an overlay shows until someone changes it: centred, dimmed, closes on outside click. */
export const DEFAULT_OVERLAY: OverlaySettings = {
  position: 'center',
  closeOnOutsideClick: true,
  background: { color: '#000000', opacity: 0.4 },
};

function commit(frame: FrameNode, patch: Partial<OverlaySettings>) {
  const overlay = { ...(frame.overlay ?? DEFAULT_OVERLAY), ...patch };
  runCommand(updateNodesCommand(messages.commands.changeOverlay, { [frame.id]: { overlay } }));
}

function ManualPosition({ frame, settings }: { frame: FrameNode; settings: OverlaySettings }) {
  return (
    <Grid columns={['1fr', '1fr']} gap="size-100">
      <NumberProp
        label={text.overlayX}
        value={settings.x ?? 0}
        onCommit={(x) => {
          commit(frame, { x });
        }}
      />
      <NumberProp
        label={text.overlayY}
        value={settings.y ?? 0}
        onCommit={(y) => {
          commit(frame, { y });
        }}
      />
    </Grid>
  );
}

export function OverlayFields({ frame }: { readonly frame: FrameNode }) {
  const settings = frame.overlay ?? DEFAULT_OVERLAY;
  return (
    <PropertySection title={text.overlayHeading}>
      <PickerProp
        label={text.overlayPositionLabel}
        value={settings.position}
        options={text.overlayPositions}
        onChange={(position) => {
          commit(frame, { position, x: settings.x ?? 0, y: settings.y ?? 0 });
        }}
      />
      {settings.position === 'manual' ? <ManualPosition frame={frame} settings={settings} /> : null}
      <Checkbox
        isSelected={settings.closeOnOutsideClick}
        onChange={(closeOnOutsideClick) => {
          commit(frame, { closeOnOutsideClick });
        }}
      >
        {text.closeOnOutsideClick}
      </Checkbox>
      <Checkbox
        isSelected={settings.background !== null}
        onChange={(dim) => {
          commit(frame, { background: dim ? DEFAULT_OVERLAY.background : null });
        }}
      >
        {text.dimBackground}
      </Checkbox>
      <Note>{text.overlayNote(frame.name)}</Note>
    </PropertySection>
  );
}
