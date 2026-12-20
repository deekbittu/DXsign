# ui/feedback

How DXH Studio tells the user about problems.

- `problemReporter.ts` records every problem: it adds the plain message, code, time and
  technical details to an in-memory list for this session and to the saved error log
  (through the platform adapter). If the saved log fails, DXH-LOG-001 is recorded once
  and the failure is written to the console, so nothing is lost silently.
- `problems.ts` holds the app-wide reporter and the toasts: error toasts stay until closed,
  success toasts close after 5 seconds.
- `installGlobalErrorHandlers.ts` catches errors that nothing else handled
  (DXH-APP-001).
- `ProblemAlert.tsx` is the InlineAlert used inside panels and forms: what happened, how to
  fix it, whether work is safe, verb-first action buttons, the code in small text, and
  technical details under "Show details" (`ProblemDetails.tsx`).
- `CrashBoundary.tsx` catches a crashed view and shows DXH-APP-002 with **Reload DXH Studio**.

All wording comes from `../messages.ts`. Every error code is explained in `HELP.md`.
