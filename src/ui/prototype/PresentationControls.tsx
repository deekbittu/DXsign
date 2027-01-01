// The bar above the running prototype: restart, back, the device size, full screen and
// leave. Changing the device is saved on the page and can be undone.
import { ActionButton, Flex, Item, Picker, Text, View } from '@adobe/react-spectrum';
import Back from '@spectrum-icons/workflow/Back';
import Close from '@spectrum-icons/workflow/Close';
import FullScreen from '@spectrum-icons/workflow/FullScreen';
import Refresh from '@spectrum-icons/workflow/Refresh';
import type { Key } from 'react';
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

export function PresentationControls({ pageId, settings }: PresentationControlsProps) {
  const text = messages.prototype.presentation;
  const { restart, close, run } = usePlayerStore.getState();
  return (
    <View backgroundColor="gray-75" paddingX="size-150" borderBottomWidth="thin">
      <Flex alignItems="center" gap="size-100" height="size-600">
        <ActionButton isQuiet onPress={restart}>
          <Refresh />
          <Text>{text.restart}</Text>
        </ActionButton>
        <ActionButton
          isQuiet
          onPress={() => {
            run({ type: 'back' });
          }}
        >
          <Back />
          <Text>{text.back}</Text>
        </ActionButton>
        <DevicePicker pageId={pageId} settings={settings} />
        <Text marginStart="auto">{text.hint}</Text>
        <ActionButton isQuiet onPress={toggleFullScreen}>
          <FullScreen />
          <Text>{text.fullScreen}</Text>
        </ActionButton>
        <ActionButton isQuiet onPress={close}>
          <Close />
          <Text>{text.close}</Text>
        </ActionButton>
      </Flex>
    </View>
  );
}
