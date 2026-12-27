// Checks that uncaught errors and rejected promises are reported as DXH-APP-001
// and shown with plain text, and that the handlers can be removed.
import type { ErrorLogStore } from '../../platform/platformAdapter';
import { messages } from '../messages';
import { installGlobalErrorHandlers } from './installGlobalErrorHandlers';
import { createProblemReporter } from './problemReporter';
import { formatProblemToast } from './problems';

const quietStore: ErrorLogStore = {
  add: () => Promise.resolve(),
  listRecent: () => Promise.resolve([]),
  clear: () => Promise.resolve(),
};

function rejectionEvent(reason: unknown): Event {
  return Object.assign(new Event('unhandledrejection'), { reason });
}

describe('installGlobalErrorHandlers', () => {
  it('reports uncaught errors and rejections until removed', () => {
    const reporter = createProblemReporter(quietStore);
    const shown = vi.fn();
    const remove = installGlobalErrorHandlers(window, reporter, shown);

    window.dispatchEvent(new ErrorEvent('error', { error: new Error('render failed') }));
    window.dispatchEvent(rejectionEvent(new Error('fetch failed')));
    remove();
    window.dispatchEvent(rejectionEvent(new Error('after removal')));

    expect(shown).toHaveBeenCalledTimes(2);
    const problems = reporter.sessionProblems();
    expect(problems.map((problem) => problem.code)).toEqual(['DXH-APP-001', 'DXH-APP-001']);
    expect(problems[1]?.details).toContain('render failed');
  });

  it('ignores the harmless ResizeObserver loop notice', () => {
    const reporter = createProblemReporter(quietStore);
    const shown = vi.fn();
    const remove = installGlobalErrorHandlers(window, reporter, shown);
    const message = 'ResizeObserver loop completed with undelivered notifications.';
    window.dispatchEvent(new ErrorEvent('error', { message }));
    remove();
    expect(shown).not.toHaveBeenCalled();
  });

  it('formats the toast with what happened, work safety and the code', () => {
    const reporter = createProblemReporter(quietStore);
    const problem = reporter.report('unexpected', new Error('x'));
    const text = messages.errors.unexpected;
    expect(formatProblemToast(problem)).toBe(`${text.what} ${text.workSafety} Code: DXH-APP-001`);
    expect(formatProblemToast(problem)).not.toMatch(/undefined|null|NaN/);
  });
});
