// The animation of a link: its kind, direction (for moving kinds), duration and easing,
// with the four points of a custom curve.
import { Grid } from '@adobe/react-spectrum';
import {
  DIRECTIONAL_TRANSITIONS,
  withCurvePoint,
  withEasingType,
  withTransitionType,
} from '../../prototype/model/transitionEdits';
import type { Transition } from '../../prototype/model/reactionTypes';
import { messages } from '../messages';
import { NumberProp, PickerProp } from '../properties/fields';

const text = messages.prototype;
const MAX_DURATION_MS = 10_000;
/** Curve handles may overshoot vertically; horizontally they stay within the time. */
const CURVE_Y_LIMIT = 3;

interface TransitionFieldsProps {
  readonly transition: Transition;
  readonly onChange: (transition: Transition) => void;
}

function CurveFields({ transition, onChange }: TransitionFieldsProps) {
  const curve = transition.easing.curve;
  if (transition.easing.type !== 'custom' || !curve) return null;
  return (
    <Grid columns={['1fr', '1fr']} gap="size-100">
      {curve.map((value, index) => (
        <NumberProp
          key={text.curvePoints[index]}
          label={text.curvePoints[index] ?? ''}
          value={value}
          step={0.01}
          minValue={index % 2 === 0 ? 0 : -CURVE_Y_LIMIT}
          maxValue={index % 2 === 0 ? 1 : CURVE_Y_LIMIT}
          onCommit={(next) => {
            onChange(withCurvePoint(transition, index, next));
          }}
        />
      ))}
    </Grid>
  );
}

function TimingFields({ transition, onChange }: TransitionFieldsProps) {
  return (
    <>
      <NumberProp
        label={text.durationLabel}
        value={transition.durationMs}
        minValue={1}
        maxValue={MAX_DURATION_MS}
        onCommit={(durationMs) => {
          onChange({ ...transition, durationMs });
        }}
      />
      <PickerProp
        label={text.easingLabel}
        value={transition.easing.type}
        options={text.easings}
        onChange={(type) => {
          onChange(withEasingType(transition, type));
        }}
      />
      <CurveFields transition={transition} onChange={onChange} />
    </>
  );
}

export function TransitionFields({ transition, onChange }: TransitionFieldsProps) {
  return (
    <>
      <PickerProp
        label={text.transitionLabel}
        value={transition.type}
        options={text.transitions}
        onChange={(type) => {
          onChange(withTransitionType(transition, type));
        }}
      />
      {transition.direction && DIRECTIONAL_TRANSITIONS.has(transition.type) ? (
        <PickerProp
          label={text.directionLabel}
          value={transition.direction}
          options={text.directions}
          onChange={(direction) => {
            onChange({ ...transition, direction });
          }}
        />
      ) : null}
      {transition.type === 'instant' ? null : (
        <TimingFields transition={transition} onChange={onChange} />
      )}
    </>
  );
}
