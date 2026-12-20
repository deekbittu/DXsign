// Reads .dxh text into a document: parse strict JSON, upgrade older formats, check it
// against the schema and internal links. Never throws on a bad file: every problem comes
// back with its line in the file so the user can fix it.
import type { DxhDocument } from '../document/documentModel';
import { checkReferences, type ReferenceProblem } from './checkReferences';
import { locateJsonPath, type JsonPath } from './locateJsonPath';
import { migrateToCurrent } from './migrations/migrations';
import { parseJsonText, type JsonSyntaxReason } from './parseJsonText';
import type { TextPosition } from './textPosition';
import { validateDxhSchema, type SchemaProblem } from './validateDxh';

export type DxhReadProblem =
  | { readonly kind: 'syntax'; readonly reason: JsonSyntaxReason; readonly position: TextPosition }
  | { readonly kind: 'not-dxh' }
  | { readonly kind: 'newer-version'; readonly version: number }
  | {
      readonly kind: 'invalid';
      readonly problem: SchemaProblem['kind'] | ReferenceProblem['kind'];
      readonly path: JsonPath;
      readonly detail: string;
      readonly position: TextPosition;
    };

export type DxhReadResult =
  | { readonly ok: true; readonly document: DxhDocument; readonly migratedFrom: number | null }
  | { readonly ok: false; readonly problem: DxhReadProblem };

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function invalid(text: string, problem: SchemaProblem | ReferenceProblem): DxhReadResult {
  return {
    ok: false,
    problem: {
      kind: 'invalid',
      problem: problem.kind,
      path: problem.path,
      detail: problem.detail,
      position: locateJsonPath(text, problem.path),
    },
  };
}

export function readDxh(text: string): DxhReadResult {
  const parsed = parseJsonText(text);
  if (!parsed.ok) return { ok: false, problem: { kind: 'syntax', ...parsed.problem } };
  if (!isPlainObject(parsed.value)) return { ok: false, problem: { kind: 'not-dxh' } };

  const migrated = migrateToCurrent(parsed.value);
  if (!migrated.ok) {
    return migrated.reason === 'newer-version' && typeof migrated.version === 'number'
      ? { ok: false, problem: { kind: 'newer-version', version: migrated.version } }
      : { ok: false, problem: { kind: 'not-dxh' } };
  }

  const schemaProblem = validateDxhSchema(migrated.document);
  if (schemaProblem) return invalid(text, schemaProblem);
  const document = migrated.document as unknown as DxhDocument;
  const referenceProblem = checkReferences(document);
  if (referenceProblem) return invalid(text, referenceProblem);
  return { ok: true, document, migratedFrom: migrated.migratedFrom };
}
