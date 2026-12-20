// Where ruler marks go: picks a step (1, 2, 5, 10, 20, 50, ...) so labeled marks are at
// least 60 screen pixels apart at any zoom level.
export const MIN_LABEL_SPACING_PX = 60;
const HALF_DECADE = 5;
const STEP_MULTIPLIERS = [1, 2, HALF_DECADE] as const;
const DECADE = 10;
const MAX_DECADES = 12;

export function rulerStep(zoom: number): number {
  let decade = 1;
  for (let index = 0; index < MAX_DECADES; index += 1) {
    for (const multiplier of STEP_MULTIPLIERS) {
      const step = multiplier * decade;
      if (step * zoom >= MIN_LABEL_SPACING_PX) return step;
    }
    decade *= DECADE;
  }
  return decade;
}

/** Page positions of labeled marks between `start` and `end`. */
export function rulerMarks(start: number, end: number, step: number): number[] {
  const marks: number[] = [];
  for (let value = Math.ceil(start / step) * step; value <= end; value += step) marks.push(value);
  return marks;
}
