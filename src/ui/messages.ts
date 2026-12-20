// Every piece of user-facing text in DXsign, grouped by feature.
// Components read text from here so wording stays consistent and testable.
// Error messages follow one pattern: what happened, how to fix it, and whether work is safe.

export interface ProblemText {
  /** Short code shown in small text, searchable in the error log and HELP.md. */
  readonly code: string;
  /** What happened, in plain words. */
  readonly what: string;
  /** How to fix it, as clear steps. */
  readonly fix: string;
  /** Whether the user's work is safe. */
  readonly workSafety: string;
}

export const messages = {
  app: {
    name: 'DXsign',
    tagline: 'Offline-first design tool',
    logoLabel: 'DXsign logo',
  },
  theme: {
    switchToLight: 'Switch to light theme',
    switchToDark: 'Switch to dark theme',
  },
  document: {
    untitledName: 'Untitled design',
    firstPageName: 'Page 1',
  },
  commands: {
    renameDocument: 'Rename document',
  },
  problems: {
    showDetails: 'Show details',
    codeLabel: 'Code',
    reloadApp: 'Reload DXsign',
    closeMessage: 'Close message',
  },
  errors: {
    unexpected: {
      code: 'DXH-APP-001',
      what: 'DXsign ran into a problem it didn’t expect.',
      fix: 'You can keep working. If something looks wrong, save a copy with Save as, then reload DXsign.',
      workSafety: 'Your open work has not been changed.',
    },
    viewCrashed: {
      code: 'DXH-APP-002',
      what: 'This part of DXsign stopped working.',
      fix: 'Reload DXsign to continue.',
      workSafety: 'Your last autosave is kept and will be offered when DXsign starts again.',
    },
    errorLogUnavailable: {
      code: 'DXH-LOG-001',
      what: 'Problems can’t be saved to the error log right now, so the log only shows problems from this session.',
      fix: 'Free up space in Settings → Storage, then reload DXsign.',
      workSafety: 'Your work is not affected.',
    },
  },
} as const satisfies { errors: Record<string, ProblemText> } & Record<string, unknown>;

export type ProblemKey = keyof typeof messages.errors;
