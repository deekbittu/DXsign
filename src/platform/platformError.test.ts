// Checks that browser errors are turned into the right kind of platform error.
import { PlatformError, isUserCancellation, toPlatformError } from './platformError';

function domError(name: string): Error {
  const error = new Error(`${name} happened`);
  error.name = name;
  return error;
}

describe('toPlatformError', () => {
  it('maps known browser errors to plain kinds', () => {
    expect(toPlatformError(domError('NotAllowedError'), 'read-failed', 'Test').kind).toBe(
      'permission-denied',
    );
    expect(toPlatformError(domError('QuotaExceededError'), 'write-failed', 'Test').kind).toBe(
      'storage-full',
    );
    expect(toPlatformError(domError('NotFoundError'), 'read-failed', 'Test').kind).toBe(
      'not-found',
    );
  });

  it('uses the fallback kind and keeps the original error as the cause', () => {
    const original = new Error('disk unplugged');
    const wrapped = toPlatformError(original, 'write-failed', 'Saving a.dxh');
    expect(wrapped.kind).toBe('write-failed');
    expect(wrapped.message).toBe('Saving a.dxh: disk unplugged');
    expect(wrapped.cause).toBe(original);
  });

  it('returns platform errors unchanged', () => {
    const error = new PlatformError('unsupported', 'No OPFS');
    expect(toPlatformError(error, 'read-failed', 'Test')).toBe(error);
  });

  it('handles values that are not errors', () => {
    expect(toPlatformError('boom', 'read-failed', 'Test').message).toBe('Test: boom');
  });
});

describe('isUserCancellation', () => {
  it('recognises a closed file picker', () => {
    expect(isUserCancellation(domError('AbortError'))).toBe(true);
    expect(isUserCancellation(domError('NotAllowedError'))).toBe(false);
  });
});
