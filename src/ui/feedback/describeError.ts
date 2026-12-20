// Turns any thrown value into readable technical details for "Show details" and the
// error log. These details are never shown on their own as the main message.

const MAX_CAUSE_DEPTH = 5;

function describeOne(error: unknown): string {
  if (error instanceof Error) {
    return error.stack && error.stack.includes(error.message)
      ? error.stack
      : `${error.name}: ${error.message}\n${error.stack ?? ''}`.trim();
  }
  if (typeof error === 'string') return error;
  try {
    return JSON.stringify(error);
  } catch {
    return String(error);
  }
}

export function describeError(error: unknown): string {
  const parts: string[] = [];
  let current: unknown = error;
  for (let depth = 0; depth < MAX_CAUSE_DEPTH && current !== undefined; depth += 1) {
    parts.push(depth === 0 ? describeOne(current) : `Caused by: ${describeOne(current)}`);
    current = current instanceof Error ? current.cause : undefined;
  }
  return parts.join('\n');
}
