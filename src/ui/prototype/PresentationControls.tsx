// The bar above the running prototype: restart, back, the start flow, the device size,
// full screen and leave. Changing the device is saved on the page and can be undone.
import {
  ActionButton,
  Flex,
  Item,
  Picker,
  Text,
  Tooltip,
  TooltipTrigger,
  View,
} from '@adobe/react-spectrum';
import Back from '@spectrum-icons/workflow/Back';
import Close from '@spectrum-icons/workflow/Close';
import FullScreen from '@spectrum-icons/workflow/FullScreen';
import Refresh from '@spectrum-icons/workflow/Refresh';
import type { Key, ReactElement } from 'react';
import { selectDocument, useDocumentStore } from '../../document/documentStore';
import { runCommand } from '../../editor/tools/editorContext';
import { FRAME_PRESETS } from '../../editor/tools/framePresets';
import { presentationCommand } from '../../prototype/model/reactionCommands';
import type { PresentationSettings } from '../../prototype/model/reactionTypes';
import { usePlayerStore } from '../../prototype/player/playerStore';
import { messages } from '../messages';

const FRAME_SIZE_KEY = 'frame';
const DEVICE_PRESETS = FRAME_PRESETS.filter((preset) => preset.group !== 'paper');

function deviceKey(device: PresentationSettings['device']): string {
  return device ? `${String(device.width)}x${String(device.height)}` : FRAME_SIZE_KEY;
}

function chooseDevice(pageId: string, settings: PresentationSettings, key: Key) {
  const preset = DEVICE_PRESETS.find((candidate) => deviceKey(candidate) === key);
  const device = preset ? { width: preset.width, height: preset.height } : null;
  if (deviceKey(device) === deviceKey(settings.device)) return;
  runCommand(presentationCommand(pageId, { ...settings, device }));
}

function toggleFullScreen() {
  if (window.document.fullscreenElement) void window.document.exitFullscreen();
  else void window.document.documentElement.requestFullscreen();
}

interface PresentationControlsProps {
  readonly pageId: string;
  readonly settings: PresentationSettings;
}

function DevicePicker({ pageId, settings }: PresentationControlsProps) {
  const text = messages.prototype.presentation;
  return (
    <Picker
      label={text.deviceLabel}
      labelPosition="side"
      isQuiet
      selectedKey={deviceKey(settings.device)}
      onSelectionChange={(key) => {
        if (key !== null) chooseDevice(pageId, settings, key);
      }}
    >
      {[
        <Item key={FRAME_SIZE_KEY}>{text.frameSize}</Item>,
        ...DEVICE_PRESETS.map((preset) => (
          <Item key={deviceKey(preset)}>{messages.framePresets.name(preset)}</Item>
        )),
      ]}
    </Picker>
  );
}

function FlowPicker({ pageId }: { readonly pageId: string }) {
  const text = messages.prototype.presentation;
  const document = useDocumentStore(selectDocument);
  const startId = usePlayerStore((state) => state.session?.startId);
  const flows = document.pages.find((page) => page.id === pageId)?.flows ?? [];
  if (flows.length === 0) return null;
  const playing = flows.find((flow) => flow.startFrameId === startId);
  return (
    <Picker
      label={text.flowLabel}
      labelPosition="side"
      isQuiet
      selectedKey={playing?.id ?? null}
      onSelectionChange={(key) => {
        const flow = flows.find((candidate) => candidate.id === key);
        if (flow) usePlayerStore.getState().open(pageId, flow.startFrameId);
      }}
    >
      {flows.map((flow) => (
        <Item key={flow.id}>{flow.name}</Item>
      ))}
    </Picker>
  );
}

interface BarButtonProps {
  readonly label: string;
  readonly icon: ReactElement;
  readonly onPress: () => void;
}

/** An icon button with its name (and key) in a tooltip, to keep the bar short. */
function BarButton({ label, icon, onPress }: BarButtonProps) {
  return (
    <TooltipTrigger>
      <ActionButton isQuiet aria-label={label} onPress={onPress}>
        {icon}
      </ActionButton>
      <Tooltip>{label}</Tooltip>
    </TooltipTrigger>
  );
}

export function PresentationControls({ pageId, settings }: PresentationControlsProps) {
  const text = messages.prototype.presentation;
  const { restart, close, run } = usePlayerStore.getState();
  return (
    <View backgroundColor="gray-75" paddingX="size-150" borderBottomWidth="thin">
      <Flex alignItems="center" gap="size-100" height="size-600">
        <BarButton label={text.restart} icon={<Refresh />} onPress={restart} />
        <BarButton
          label={text.back}
          icon={<Back />}
          onPress={() => {
            run({ type: 'back' });
          }}
        />
        <FlowPicker pageId={pageId} />
        <DevicePicker pageId={pageId} settings={settings} />
        <Text
          marginStart="auto"
          UNSAFE_style={{ whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}
        >
          {text.hint}
        </Text>
        <BarButton label={text.fullScreen} icon={<FullScreen />} onPress={toggleFullScreen} />
        <BarButton label={text.close} icon={<Close />} onPress={close} />
      </Flex>
    </View>
  );
}
