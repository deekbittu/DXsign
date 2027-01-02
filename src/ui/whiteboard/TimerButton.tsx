// The board timer in the top bar: a clock button that shows the time left while the timer
// runs and opens the timer's controls. When the time is up it plays a chime (unless
// muted) and says so in a toast.
import {
  ActionButton,
  Button,
  ButtonGroup,
  Content,
  Dialog,
  DialogTrigger,
  Flex,
  Heading,
  NumberField,
  Switch,
  Text,
} from '@adobe/react-spectrum';
import Clock from '@spectrum-icons/workflow/Clock';
import { useEffect, useRef, useState, type ComponentRef } from 'react';
import { playChime } from '../../whiteboard/timer/chime';
import {
  clockText,
  MAX_TIMER_MINUTES,
  timeLeft,
  useTimerStore,
} from '../../whiteboard/timer/timerStore';
import { showInfoToast } from '../feedback/problems';
import { messages } from '../messages';

const text = messages.whiteboard.timer;
const TICK_MS = 250;

/** Time left, updated a few times a second while the timer runs; ends the timer at zero. */
function useTimeLeft(): number {
  const timer = useTimerStore();
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (timer.status !== 'running') return undefined;
    const id = window.setInterval(() => {
      const current = Date.now();
      setNow(current);
      if (timeLeft(useTimerStore.getState(), current) > 0) return;
      useTimerStore.getState().reset();
      if (!useTimerStore.getState().muted) playChime();
      showInfoToast(text.timeUp);
    }, TICK_MS);
    return () => {
      window.clearInterval(id);
    };
  }, [timer.status]);
  // Only a running timer depends on the clock; idle and paused ones ignore `now`.
  return timeLeft(timer, now);
}

const MAIN_ACTION = {
  idle: { label: text.start, run: 'start' },
  running: { label: text.pause, run: 'pause' },
  paused: { label: text.resume, run: 'resume' },
} as const;

/**
 * One main button (Start, Pause or Resume) that keeps the focus as it changes, and Reset.
 * Reset turns itself off, so it hands the focus to the main button: focus stays in the
 * popover and Escape still closes it.
 */
function TimerActions() {
  const timer = useTimerStore();
  const mainButton = useRef<ComponentRef<typeof Button>>(null);
  const main = MAIN_ACTION[timer.status];
  return (
    <ButtonGroup>
      <Button
        ref={mainButton}
        variant={timer.status === 'running' ? 'primary' : 'accent'}
        onPress={() => {
          timer[main.run](Date.now());
        }}
      >
        {main.label}
      </Button>
      <Button
        variant="secondary"
        isDisabled={timer.status === 'idle'}
        onPress={() => {
          timer.reset();
          mainButton.current?.focus();
        }}
      >
        {text.reset}
      </Button>
    </ButtonGroup>
  );
}

function TimerControls({ left }: { readonly left: number }) {
  const timer = useTimerStore();
  return (
    <Flex direction="column" gap="size-150">
      <Text>{text.timeLeft(clockText(left))}</Text>
      <NumberField
        label={text.minutes}
        value={timer.minutes}
        minValue={1}
        maxValue={MAX_TIMER_MINUTES}
        isDisabled={timer.status !== 'idle'}
        onChange={(minutes) => {
          if (Number.isFinite(minutes)) timer.setMinutes(minutes);
        }}
      />
      <Switch isSelected={timer.muted} onChange={timer.setMuted}>
        {text.mute}
      </Switch>
      <TimerActions />
    </Flex>
  );
}

export function TimerButton() {
  const left = useTimeLeft();
  const status = useTimerStore((state) => state.status);
  return (
    <DialogTrigger type="popover" placement="bottom end">
      <ActionButton isQuiet aria-label={text.open}>
        <Clock />
        {status === 'idle' ? null : <Text>{clockText(left)}</Text>}
      </ActionButton>
      <Dialog size="S">
        <Heading>{text.title}</Heading>
        <Content>
          <TimerControls left={left} />
        </Content>
      </Dialog>
    </DialogTrigger>
  );
}
