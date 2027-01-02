// The timer's chime: two soft bell tones made by the browser (Web Audio), so no sound
// file is needed. Does nothing where the browser has no audio.
const FIRST_TONE_HZ = 880;
/** The second tone is a fifth above the first. */
const FIFTH = 1.5;
const TONES_HZ: readonly number[] = [FIRST_TONE_HZ, FIRST_TONE_HZ * FIFTH];
const TONE_GAP_S = 0.25;
const TONE_LENGTH_S = 0.9;
const PEAK_GAIN = 0.2;
const QUIET_GAIN = 0.0001;
const ATTACK_S = 0.02;
const MS_PER_SECOND = 1000;
/** Extra time before the audio context is closed, after the last tone. */
const CLOSE_AFTER_MS = 100;

export function playChime(): void {
  if (typeof AudioContext === 'undefined') return;
  const context = new AudioContext();
  TONES_HZ.forEach((frequency, index) => {
    const startAt = context.currentTime + index * TONE_GAP_S;
    const oscillator = context.createOscillator();
    const gain = context.createGain();
    oscillator.type = 'sine';
    oscillator.frequency.value = frequency;
    gain.gain.setValueAtTime(QUIET_GAIN, startAt);
    gain.gain.exponentialRampToValueAtTime(PEAK_GAIN, startAt + ATTACK_S);
    gain.gain.exponentialRampToValueAtTime(QUIET_GAIN, startAt + TONE_LENGTH_S);
    oscillator.connect(gain).connect(context.destination);
    oscillator.start(startAt);
    oscillator.stop(startAt + TONE_LENGTH_S);
  });
  const lastEnd = (TONES_HZ.length - 1) * TONE_GAP_S + TONE_LENGTH_S;
  window.setTimeout(() => void context.close(), lastEnd * MS_PER_SECOND + CLOSE_AFTER_MS);
}
