// Simple line illustrations for empty states, drawn in the current text color so they
// suit both themes.
import type { ReactNode } from 'react';

const ILLUSTRATION_SIZE = 96;
const ILLUSTRATION_STROKE_WIDTH = 2;

function Illustration({ children }: { children: ReactNode }) {
  return (
    <svg
      width={ILLUSTRATION_SIZE}
      height={ILLUSTRATION_SIZE}
      viewBox="0 0 96 96"
      fill="none"
      stroke="currentColor"
      strokeWidth={ILLUSTRATION_STROKE_WIDTH}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      // IllustratedMessage fills its illustration by default; these are line drawings.
      style={{ fill: 'none' }}
    >
      {children}
    </svg>
  );
}

/** Three stacked sheets: an empty list of layers. */
export function LayersIllustration() {
  return (
    <Illustration>
      <path d="M48 20 80 36 48 52 16 36z" />
      <path d="M16 48l32 16 32-16" strokeDasharray="4 5" />
      <path d="M16 60l32 16 32-16" strokeDasharray="4 5" />
    </Illustration>
  );
}

/** Two screens with a dashed arrow between them: nothing is linked yet. */
export function LinkIllustration() {
  return (
    <Illustration>
      <rect x="10" y="26" width="26" height="44" rx="4" />
      <rect x="60" y="26" width="26" height="44" rx="4" />
      <circle cx="36" cy="48" r="3" />
      <path d="M39 48c8 0 10-14 21-14" strokeDasharray="4 5" />
      <path d="M54 30l6 4-6 4" />
    </Illustration>
  );
}

/** A pointer next to an empty selection box: nothing is selected. */
export function SelectionIllustration() {
  return (
    <Illustration>
      <rect x="14" y="18" width="48" height="40" rx="4" strokeDasharray="5 5" />
      <path d="M58 52l20 8-8 3-3 8z" />
    </Illustration>
  );
}

/** A single document with a folded corner: no recent files. */
export function RecentFilesIllustration() {
  return (
    <Illustration>
      <path d="M28 14h28l14 14v54H28z" />
      <path d="M56 14v14h14" />
      <path d="M38 46h22M38 56h22M38 66h14" strokeDasharray="4 5" />
    </Illustration>
  );
}

/** Two overlapping notes, the front one with a folded corner: an empty board. */
export function BoardIllustration() {
  return (
    <Illustration>
      <path d="M22 30h36v36H22z" strokeDasharray="4 5" />
      <path d="M38 42h36v26l-10 10H38z" />
      <path d="M64 78V68h10" />
    </Illustration>
  );
}
