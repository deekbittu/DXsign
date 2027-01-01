// The app-wide problem reporter, connected to the platform's saved error log, and the
// toast that tells the user about a background problem.
import { ToastQueue } from '@adobe/react-spectrum';
import { getPlatform } from '../../platform/getPlatform';
import { messages } from '../messages';
import {
  createProblemReporter,
  type ProblemReporter,
  type ReportedProblem,
} from './problemReporter';

/** Success toasts close themselves; error toasts stay until the user closes them. */
export const SUCCESS_TOAST_TIMEOUT_MS = 5000;

let reporter: ProblemReporter | null = null;
let closePreviousSuccess: (() => void) | null = null;

export function getProblemReporter(): ProblemReporter {
  reporter ??= createProblemReporter(getPlatform().errorLog);
  return reporter;
}

/** One-line toast text: what happened, whether work is safe, and the code. */
export function formatProblemToast(problem: ReportedProblem): string {
  const text = messages.errors[problem.key];
  return `${text.what} ${text.workSafety} ${messages.problems.codeLabel}: ${text.code}`;
}

export function showProblemToast(problem: ReportedProblem): void {
  ToastQueue.negative(formatProblemToast(problem));
}

/** Replaces the previous success toast, so saving often never builds a queue of old news. */
/** A note about something that happened alongside the person's action; closes by itself. */
export function showInfoToast(text: string): void {
  ToastQueue.info(text, { timeout: SUCCESS_TOAST_TIMEOUT_MS });
}

export function showSuccessToast(text: string): void {
  closePreviousSuccess?.();
  closePreviousSuccess = ToastQueue.positive(text, { timeout: SUCCESS_TOAST_TIMEOUT_MS });
}
