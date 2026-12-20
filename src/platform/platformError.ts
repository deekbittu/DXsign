// The one error type the platform adapter throws, so callers can explain problems
// in plain language without knowing which platform API failed.

export type PlatformErrorKind =
  | 'permission-denied'
  | 'not-found'
  | 'storage-full'
  | 'unsupported'
  | 'read-failed'
  | 'write-failed';

export class PlatformError extends Error {
  readonly kind: PlatformErrorKind;

  constructor(kind: PlatformErrorKind, technicalMessage: string, options?: { cause?: unknown }) {
    super(technicalMessage, options);
    this.name = 'PlatformError';
    this.kind = kind;
  }
}

const DOM_EXCEPTION_KINDS: Record<string, PlatformErrorKind> = {
  NotAllowedError: 'permission-denied',
  SecurityError: 'permission-denied',
  NotFoundError: 'not-found',
  QuotaExceededError: 'storage-full',
  NotSupportedError: 'unsupported',
};

/** Wraps any thrown value in a PlatformError, keeping the original as the cause. */
export function toPlatformError(
  error: unknown,
  fallbackKind: PlatformErrorKind,
  context: string,
): PlatformError {
  if (error instanceof PlatformError) return error;
  const errorName = error instanceof Error ? error.name : '';
  const kind = DOM_EXCEPTION_KINDS[errorName] ?? fallbackKind;
  const detail = error instanceof Error ? error.message : String(error);
  return new PlatformError(kind, `${context}: ${detail}`, { cause: error });
}

/** True when the user closed a file picker without choosing anything. */
export function isUserCancellation(error: unknown): boolean {
  return error instanceof Error && error.name === 'AbortError';
}
