// Layer opacity and blend mode of the selected layers. Groups pass their opacity to their
// children but have no blend mode of their own yet, so the blend mode is hidden for them.
import { Grid } from '@adobe/react-spectrum';
import type { BlendMode, DxhNode } from '../../document/nodes/nodeTypes';
import { messages } from '../messages';
import { NumberProp, PickerProp, PropertySection } from './fields';
import { commitChange, sharedValue } from './selectionEdits';

const text = messages.properties;
const PERCENT = { style: 'percent' } as const;

export function LayerSection({ nodes }: { readonly nodes: readonly DxhNode[] }) {
  return (
    <PropertySection title={text.sections.layer}>
      <Grid columns={['1fr', '1fr']} gap="size-100">
        <NumberProp
          label={text.fields.opacity}
          value={sharedValue(nodes, (node) => node.opacity)}
          minValue={0}
          maxValue={1}
          step={0.01}
          formatOptions={PERCENT}
          onCommit={(opacity) => {
            commitChange(messages.commands.changeProperty(text.fields.opacity), () => ({
              opacity,
            }));
          }}
        />
        {nodes.some((node) => node.type === 'group') ? null : (
          <PickerProp<BlendMode>
            label={text.fields.blendMode}
            value={sharedValue(nodes, (node) => node.blendMode)}
            options={text.blendModes}
            onChange={(blendMode) => {
              commitChange(messages.commands.changeProperty(text.fields.blendMode), () => ({
                blendMode,
              }));
            }}
          />
        )}
      </Grid>
    </PropertySection>
  );
}
