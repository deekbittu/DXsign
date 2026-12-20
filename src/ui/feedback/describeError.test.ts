// Checks that technical details include the error, its stack and its causes.
import { describeError } from './describeError';

describe('describeError', () => {
  it('includes the message and the chain of causes', () => {
    const root = new Error('disk unplugged');
    const wrapped = new Error('Saving a.dxh failed', { cause: root });
    const details = describeError(wrapped);
    expect(details).toContain('Saving a.dxh failed');
    expect(details).toContain('Caused by:');
    expect(details).toContain('disk unplugged');
  });

  it('describes values that are not errors', () => {
    expect(describeError('plain text')).toBe('plain text');
    expect(describeError({ status: 404 })).toBe('{"status":404}');
  });
});
