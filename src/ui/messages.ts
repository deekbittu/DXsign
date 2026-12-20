// Every piece of user-facing text in DXsign, grouped by feature.
// Components read text from here so wording stays consistent and testable.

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
} as const;
