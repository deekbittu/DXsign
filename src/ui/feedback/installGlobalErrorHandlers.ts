// Catches problems that no other code handled (uncaught errors and rejected promises)
// so they still reach the error log and the user is told.
import type { ProblemReporter } from './problemReporter';

export function installGlobalErrorHandlers(
  target: Window,
  reporter: ProblemReporter,
  onReported: (problem: ReturnType<ProblemReporter['report']>) => void,
): () => void {
  const handleError = (event: ErrorEvent) => {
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
