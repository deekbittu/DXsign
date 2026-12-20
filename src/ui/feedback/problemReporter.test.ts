// Checks that problems are recorded in the session list and the saved log, and that a
// failing log is itself reported once (DXH-LOG-001) instead of being swallowed.
import type { ErrorLogEntry, ErrorLogStore } from '../../platform/platformAdapter';
import { messages } from '../messages';
import { MAX_SESSION_PROBLEMS, createProblemReporter } from './problemReporter';

const FIXED_TIME = new Date('2026-12-20T10:00:00.000Z');

function memoryStore(): ErrorLogStore & { saved: ErrorLogEntry[] } {
  const saved: ErrorLogEntry[] = [];
  return {
    saved,
    add: (entry) => {
      saved.push(entry);
      return Promise.resolve();
    },
    listRecent: () => Promise.resolve([...saved].reverse()),
    clear: () => Promise.resolve(),
  };
}

function failingStore(): ErrorLogStore {
  return {
    add: () => Promise.reject(new Error('QuotaExceededError')),
    listRecent: () => Promise.resolve([]),
    clear: () => Promise.resolve(),
  };
}

describe('createProblemReporter', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('records a problem with its code, plain message, place and details', async () => {
    const store = memoryStore();
    const reporter = createProblemReporter(store, () => FIXED_TIME);
    const problem = reporter.report('unexpected', new Error('boom'), 'Layers panel');
    await Promise.resolve();
    expect(problem.code).toBe('DXH-APP-001');
    expect(problem.message).toBe(`${messages.errors.unexpected.what} (Layers panel)`);
    expect(problem.details).toContain('boom');
    expect(store.saved).toEqual([
      {
        time: FIXED_TIME.toISOString(),
        code: 'DXH-APP-001',
        message: problem.message,
        details: problem.details,
      },
    ]);
    expect(reporter.sessionProblems()[0]).toBe(problem);
  });

  it('notifies subscribers until they unsubscribe', () => {
    const reporter = createProblemReporter(memoryStore());
    const listener = vi.fn();
    const unsubscribe = reporter.subscribe(listener);
    reporter.report('unexpected', 'first');
    unsubscribe();
    reporter.report('unexpected', 'second');
    expect(listener).toHaveBeenCalledOnce();
  });

  it('keeps only the most recent problems in memory', () => {
    const reporter = createProblemReporter(memoryStore());
    for (let index = 0; index < MAX_SESSION_PROBLEMS + 5; index += 1) {
      reporter.report('unexpected', `problem ${String(index)}`);
    }
    expect(reporter.sessionProblems()).toHaveLength(MAX_SESSION_PROBLEMS);
  });

  it('reports DXH-LOG-001 once when the saved log fails', async () => {
    const consoleError = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    const reporter = createProblemReporter(failingStore());
    reporter.report('unexpected', 'first');
    reporter.report('unexpected', 'second');
    await new Promise((resolve) => setTimeout(resolve, 0));
    const codes = reporter.sessionProblems().map((problem) => problem.code);
    expect(codes.filter((code) => code === 'DXH-LOG-001')).toHaveLength(1);
    expect(reporter.sessionProblems()[0]?.message).toBe(messages.errors.errorLogUnavailable.what);
    expect(consoleError).toHaveBeenCalledTimes(2);
  });
});
