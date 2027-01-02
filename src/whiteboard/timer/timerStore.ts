// The board timer, kept in the app and not in files: how long it runs, whether it is
// running or paused, when it ends, and whether the chime is muted. Times are passed in,
// so the countdown can be checked without waiting.
import { create } from 'zustand';

export const DEFAULT_TIMER_MINUTES = 5;
export const MAX_TIMER_MINUTES = 120;
const MS_PER_MINUTE = 60_000;

export type TimerStatus = 'idle' | 'running' | 'paused';

interface TimerState {
  minutes: number;
  status: TimerStatus;
  /** When a running timer ends (ms since 1970). */
  endsAt: number;
  /** What was left when the timer was paused. */
  pausedLeft: number;
  muted: boolean;
  setMinutes: (minutes: number) => void;
  setMuted: (muted: boolean) => void;
  start: (now: number) => void;
  pause: (now: number) => void;
  resume: (now: number) => void;
  reset: () => void;
}

export const useTimerStore = create<TimerState>()((set, get) => ({
  minutes: DEFAULT_TIMER_MINUTES,
  status: 'idle',
  endsAt: 0,
  pausedLeft: 0,
  muted: false,
  setMinutes: (minutes) => {
    set({ minutes });
  },
  setMuted: (muted) => {
    set({ muted });
  },
  start: (now) => {
    set({ status: 'running', endsAt: now + get().minutes * MS_PER_MINUTE });
  },
  pause: (now) => {
    set({ status: 'paused', pausedLeft: Math.max(0, get().endsAt - now) });
  },
  resume: (now) => {
    set({ status: 'running', endsAt: now + get().pausedLeft });
  },
  reset: () => {
    set({ status: 'idle', endsAt: 0, pausedLeft: 0 });
  },
}));

/** Milliseconds left at `now`. */
export function timeLeft(
  state: Pick<TimerState, 'status' | 'minutes' | 'endsAt' | 'pausedLeft'>,
  now: number,
): number {
  // Never more than the whole duration, even if `now` is a moment old.
  const whole = state.minutes * MS_PER_MINUTE;
  if (state.status === 'running') return Math.min(whole, Math.max(0, state.endsAt - now));
  if (state.status === 'paused') return state.pausedLeft;
  return whole;
}

const MS_PER_SECOND = 1000;
const SECONDS_PER_MINUTE = 60;

/** "m:ss" for a number of milliseconds, rounded up to the next whole second. */
export function clockText(ms: number): string {
  const seconds = Math.ceil(ms / MS_PER_SECOND);
  const minutes = Math.floor(seconds / SECONDS_PER_MINUTE);
  const rest = String(seconds % SECONDS_PER_MINUTE).padStart(2, '0');
  return `${String(minutes)}:${rest}`;
}
