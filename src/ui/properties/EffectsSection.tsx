// Shadows and blurs of the selected layers. Shadows have a color, offset, blur and spread;
// blurs have a radius.
import { Flex, Grid, View } from '@adobe/react-spectrum';
import type { DxhNode, Effect, EffectType, ShadowEffect } from '../../document/nodes/nodeTypes';
import { convertEffect, newEffect } from '../../document/nodes/paintDefaults';
import { StylePicker } from './StylePicker';
import { messages } from '../messages';
import { ColorProp, Note, NumberProp, PickerProp, PropertySection, RowActions } from './fields';
import { removeAt, updateAt } from './listEdits';
import { commitChange, previewChange, type NodeChange } from './selectionEdits';

const text = messages.properties;
const label = messages.commands.changeProperty(text.sections.effects);

function onEffect(index: number, update: (effect: Effect) => Effect): NodeChange {
  return (node) =>
    node.effects[index] ? { effects: updateAt(node.effects, index, update) } : null;
}

function commitEffect(index: number, update: (effect: Effect) => Effect): void {
  commitChange(label, onEffect(index, update));
}

type ShadowNumber = 'x' | 'y' | 'blur' | 'spread';

function shadowField(effect: ShadowEffect, index: number, key: ShadowNumber, title: string) {
  const isSize = key === 'blur';
  return (
    <NumberProp
      key={key}
      label={title}
      value={effect[key]}
      {...(isSize ? { minValue: 0 } : {})}
      onCommit={(value) => {
        commitEffect(index, (current) =>
          'color' in current ? { ...current, [key]: value } : current,
        );
      }}
    />
  );
}

function ShadowFields({
  effect,
  index,
}: {
  readonly effect: ShadowEffect;
  readonly index: number;
}) {
  return (
    <Grid columns={['1fr', '1fr']} gap="size-100">
      {shadowField(effect, index, 'x', text.fields.offsetX)}
      {shadowField(effect, index, 'y', text.fields.offsetY)}
      {shadowField(effect, index, 'blur', text.fields.blur)}
      {shadowField(effect, index, 'spread', text.fields.spread)}
    </Grid>
  );
}

interface EffectRowProps {
  readonly effect: Effect;
  readonly index: number;
}

function EffectHeader({ effect, index }: EffectRowProps) {
  return (
    <Flex gap="size-100" alignItems="end">
      {'color' in effect ? (
        <ColorProp
          label={text.fields.color}
          value={effect.color}
          onChange={(color) => {
            const update = (current: Effect) =>
              'color' in current ? { ...current, color } : current;
            previewChange(label, onEffect(index, update));
          }}
        />
      ) : null}
      <View flex={1} minWidth={0}>
        <PickerProp<EffectType>
          label={text.fields.effectType}
          value={effect.type}
          options={text.effectTypes}
          onChange={(type) => {
            commitEffect(index, (current) => convertEffect(current, type));
          }}
        />
      </View>
      <RowActions
        visible={effect.visible}
        onToggle={() => {
          commitEffect(index, (current) => ({ ...current, visible: !current.visible }));
        }}
        onRemove={() => {
          commitChange(label, (node) => ({ effects: removeAt(node.effects, index) }));
        }}
      />
    </Flex>
  );
}

function EffectRow(props: EffectRowProps) {
  const { effect, index } = props;
  return (
    <Flex direction="column" gap="size-75">
      <EffectHeader {...props} />
      {'color' in effect ? (
        <ShadowFields effect={effect} index={index} />
      ) : (
        <NumberProp
          label={text.fields.radius}
          value={effect.radius}
          minValue={0}
          onCommit={(radius) => {
            commitEffect(index, (current) =>
              'radius' in current ? { ...current, radius } : current,
            );
          }}
        />
      )}
    </Flex>
  );
}

export function EffectsSection({ nodes }: { readonly nodes: readonly DxhNode[] }) {
  const effects = nodes[0]?.effects ?? [];
  return (
    <PropertySection
      title={text.sections.effects}
      addLabel={text.actions.addEffect}
      onAdd={() => {
        commitChange(label, (node) => ({ effects: [...node.effects, newEffect()] }));
      }}
    >
      <StylePicker type="effect" nodes={nodes} />
      {effects.length === 0 ? <Note>{text.emptyEffects}</Note> : null}
      {effects.map((effect, index) => (
        <EffectRow key={index} effect={effect} index={index} />
      ))}
    </PropertySection>
  );
}
