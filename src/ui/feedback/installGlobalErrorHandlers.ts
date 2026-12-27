// Catches problems that no other code handled (uncaught errors and rejected promises)
// so they still reach the error log and the user is told. The browser's "ResizeObserver
// loop" notice is skipped: it only means a layout change was measured one frame later,
// for example when a panel grows, and nothing is broken.
import type { ProblemReporter } from './problemReporter';

const HARMLESS_ERRORS = [/^ResizeObserver loop/];

export function isHarmlessError(message: string): boolean {
  return HARMLESS_ERRORS.some((pattern) => pattern.test(message));
}

export function installGlobalErrorHandlers(
  target: Window,
  reporter: ProblemReporter,
  onReported: (problem: ReturnType<ProblemReporter['report']>) => void,
): () => void {
  const handleError = (event: ErrorEvent) => {
    if (isHarmlessError(event.message)) return;
    onReported(reporter.report('unexpected', event.error ?? event.message));
  };
  const handleRejection = (event: PromiseRejectionEvent) => {
    onReported(reporter.report('unexpected', event.reason));
  };
  target.addEventListener('error', handleError);
  target.addEventListener('unhandledrejection', handleRejection);
  return () => {
    target.removeEventListener('error', handleError);
    target.removeEventListener('unhandledrejection', handleRejection);
  };
}
