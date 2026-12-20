// Parses .dxh text as strict JSON and, when it is broken, says where and why in terms a
// person can act on (for example "line 214 is missing a comma").
import { parse, printParseErrorCode, type ParseError } from 'jsonc-parser';
import { offsetToPosition, previousVisibleOffset, type TextPosition } from './textPosition';

export type JsonSyntaxReason = ReturnType<typeof printParseErrorCode>;

export interface JsonSyntaxProblem {
  readonly reason: JsonSyntaxReason;
  readonly position: TextPosition;
}

export type JsonParseResult =
  | { readonly ok: true; readonly value: unknown }
  | { readonly ok: false; readonly problem: JsonSyntaxProblem };

/** These problems are about something missing at the end of the previous line. */
const REASONS_REPORTED_AT_PREVIOUS_TOKEN = new Set<JsonSyntaxReason>([
  'CommaExpected',
  'ColonExpected',
  'CloseBraceExpected',
  'CloseBracketExpected',
]);

function toProblem(text: string, error: ParseError): JsonSyntaxProblem {
  const reason = printParseErrorCode(error.error);
  const offset = REASONS_REPORTED_AT_PREVIOUS_TOKEN.has(reason)
    ? previousVisibleOffset(text, error.offset)
    : error.offset;
  return { reason, position: offsetToPosition(text, offset) };
}

/** Finds where strict JSON is broken. Slower than JSON.parse, so only used after it fails. */
function locateSyntaxProblem(text: string): JsonParseResult {
  const errors: ParseError[] = [];
  const value: unknown = parse(text, errors, { disallowComments: true, allowTrailingComma: false });
  const [firstError] = errors;
  if (firstError) return { ok: false, problem: toProblem(text, firstError) };
  return { ok: true, value };
}

export function parseJsonText(text: string): JsonParseResult {
  try {
    return { ok: true, value: JSON.parse(text) as unknown };
  } catch {
    return locateSyntaxProblem(text);
  }
}
