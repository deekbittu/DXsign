# ui/settings

The Settings dialog, opened with the gear button in the top bar or on the start screen.

- **Appearance**: dark or light theme. The choice is saved through the platform adapter
  (`theme/themePreference.ts`) and restored on the next visit.
- **Storage**: how much browser storage DXH Studio uses and how much is left, **Remove
  autosaved copies** (asks first, because it can't be undone) and **Clear recent files
  list** (the files themselves are not touched).
- **Error log**: the newest 200 problems with time, code and plain message. **Copy
  details** copies the code, time, message and technical details so they can be pasted
  into Claude for help. If the saved log can't be read, this session's problems are shown.
