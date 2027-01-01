// Reads .dxh text into a document: parse strict JSON, upgrade older formats, check it
// against the schema and internal links. Versions saved inside the file come back
// separately, still as plain data; each is read the same way when it is used. Never throws on a bad file: every problem comes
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

/** A saved version written into the file by Save with versions. */
export interface DxhFileVersion {
  readonly id: string;
  readonly name: string;
  readonly savedAt: string;
  /** The document as it was, in the format version it was saved with. */
  readonly document: Readonly<Record<string, unknown>>;
}

export type DxhReadResult =
  | {
      readonly ok: true;
      readonly document: DxhDocument;
      readonly migratedFrom: number | null;
      /** Versions saved inside the file; empty for most files. */
      readonly versions: readonly DxhFileVersion[];
    }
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
  const { versions = [], ...rest } = migrated.document;
  const document = rest as unknown as DxhDocument;
  const referenceProblem = checkReferences(document);
  if (referenceProblem) return invalid(text, referenceProblem);
  const fileVersions = versions as readonly DxhFileVersion[];
  return { ok: true, document, migratedFrom: migrated.migratedFrom, versions: fileVersions };
}
