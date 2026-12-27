// Shown while the frame tool is active and nothing is selected: frame sizes grouped by use.
// Picking one adds a frame of that size next to the existing content.
import { ActionButton, Flex, Text } from '@adobe/react-spectrum';
import { addFramePreset } from '../../editor/actions/frameActions';
import { FRAME_PRESETS, PRESET_GROUPS } from '../../editor/tools/framePresets';
import { messages } from '../messages';
import { Note, PropertySection } from './fields';

const text = messages.framePresets;

export function FramePresetsSection() {
  return (
    <>
      <PropertySection title={text.title}>
        <Note>{text.hint}</Note>
      </PropertySection>
      {PRESET_GROUPS.map((group) => (
        <PropertySection key={group} title={text.groups[group] ?? group}>
          <Flex direction="column" gap="size-50">
            {FRAME_PRESETS.filter((preset) => preset.group === group).map((preset) => (
              <ActionButton
                key={`${String(preset.width)}x${String(preset.height)}`}
                isQuiet
                onPress={() => {
                  addFramePreset(preset);
                }}
                UNSAFE_style={{ justifyContent: 'flex-start' }}
              >
                <Text>{text.name(preset)}</Text>
              </ActionButton>
            ))}
          </Flex>
        </PropertySection>
      ))}
    </>
  );
}
