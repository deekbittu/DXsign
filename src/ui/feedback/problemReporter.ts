// Records every problem in one place: the saved error log, plus an in-memory list for
// this session so problems are still visible when browser storage fails.
// Nothing is swallowed: a problem that cannot be saved is kept in memory and
// also written to the browser console.
import type { ErrorLogEntry, ErrorLogStore } from '../../platform/platformAdapter';
import { messages, type ProblemKey, type ProblemText } from '../messages';
import { describeError } from './describeError';

export const MAX_SESSION_PROBLEMS = 200;

export interface ReportedProblem extends ErrorLogEntry {
  readonly key: ProblemKey;
}

type ProblemListener = (problem: ReportedProblem) => void;

export interface ProblemReporter {
  report(key: ProblemKey, error: unknown, where?: string): ReportedProblem;
  sessionProblems(): readonly ReportedProblem[];
  subscribe(listener: ProblemListener): () => void;
}

function buildMessage(text: ProblemText, where: string | undefined): string {
  return where ? `${text.what} (${where})` : text.what;
}

function createProblem(
  key: ProblemKey,
  error: unknown,
  time: Date,
  where?: string,
): ReportedProblem {
  const text = messages.errors[key];
  return {
    key,
    time: time.toISOString(),
    code: text.code,
    message: buildMessage(text, where),
    details: describeError(error),
  };
}

export function createProblemReporter(
  store: ErrorLogStore,
  now = () => new Date(),
): ProblemReporter {
  const session: ReportedProblem[] = [];
  const listeners = new Set<ProblemListener>();
  let storeFailureReported = false;

  function remember(problem: ReportedProblem): void {
    session.unshift(problem);
    session.length = Math.min(session.length, MAX_SESSION_PROBLEMS);
    listeners.forEach((listener) => {
      listener(problem);
    });
  }

  function onStoreFailure(storeError: unknown): void {
    console.error(storeError);
    if (storeFailureReported) return;
    storeFailureReported = true;
    remember(createProblem('errorLogUnavailable', storeError, now()));
  }

  return {
    report(key, error, where) {
      const problem = createProblem(key, error, now(), where);
      remember(problem);
      const { time, code, message, details } = problem;
      store.add({ time, code, message, details }).catch(onStoreFailure);
      return problem;
    },
    sessionProblems: () => session,
    subscribe(listener) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
  };
}
