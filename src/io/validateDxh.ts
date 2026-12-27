// Checks a parsed .dxh document against the published JSON Schema (schema/dxh.schema.json)
// and returns the first problem with its field path.
import Ajv2020, { type ErrorObject } from 'ajv/dist/2020';
import dxhSchema from '../../schema/dxh.schema.json';
import { NODE_TYPES } from '../document/nodes/nodeTypes';
import type { JsonPath } from './locateJsonPath';
import { pointerToPath } from './locateJsonPath';

export type SchemaProblemKind =
  | 'missing-field'
  | 'unknown-field'
  | 'wrong-type'
  | 'wrong-value'
  | 'wrong-form'
  | 'too-few-items'
  | 'duplicate-items'
  | 'asset-source';

export interface SchemaProblem {
  readonly kind: SchemaProblemKind;
  /** Path to the field the problem is about. */
  readonly path: JsonPath;
  /** The field name, allowed values or expected type, depending on the kind. */
  readonly detail: string;
}

const LAYER_TYPES = NODE_TYPES;

// strictRequired is off because the asset "oneOf" lists required fields defined one level up.
const ajv = new Ajv2020({
  strict: true,
  strictRequired: false,
  allowUnionTypes: true,
  allErrors: true,
  discriminator: true,
});
const validateSchema = ajv.compile(dxhSchema);

function describeAllowedValues(params: Record<string, unknown>): string {
  const allowed = params.allowedValues ?? params.allowedValue;
  return Array.isArray(allowed) ? allowed.join(', ') : String(allowed);
}

function toSchemaProblem(error: ErrorObject): SchemaProblem {
  const path = pointerToPath(error.instancePath);
  const params = error.params as Record<string, unknown>;
  switch (error.keyword) {
    case 'required':
      return { kind: 'missing-field', path, detail: String(params.missingProperty) };
    case 'additionalProperties':
      return {
        kind: 'unknown-field',
        path: [...path, String(params.additionalProperty)],
        detail: String(params.additionalProperty),
      };
    case 'type':
      return { kind: 'wrong-type', path, detail: String(params.type) };
    case 'const':
    case 'enum':
      return { kind: 'wrong-value', path, detail: describeAllowedValues(params) };
    case 'minItems':
      return { kind: 'too-few-items', path, detail: String(params.limit) };
    case 'uniqueItems':
      return { kind: 'duplicate-items', path, detail: '' };
    case 'oneOf':
      return path[0] === 'assets'
        ? { kind: 'asset-source', path, detail: '' }
        : { kind: 'wrong-form', path, detail: error.keyword };
    case 'discriminator':
      return { kind: 'wrong-value', path: [...path, 'type'], detail: LAYER_TYPES.join(', ') };
    default:
      return { kind: 'wrong-form', path, detail: error.keyword };
  }
}

/**
 * Picks the most helpful error. A misspelled property shows up both as "unknown property"
 * and "missing property"; the unknown one points at the typo, so it wins. Otherwise the
 * deepest error is the most specific.
 */
function pickMostHelpfulError(errors: readonly ErrorObject[]): ErrorObject | undefined {
  const typo = errors.find((error) => error.keyword === 'additionalProperties');
  if (typo) return typo;
  const usefulErrors = errors.filter((error) => error.keyword !== 'oneOf' || errors.length === 1);
  return [...usefulErrors].sort(
    (first, second) => second.instancePath.length - first.instancePath.length,
  )[0];
}

export function validateDxhSchema(document: unknown): SchemaProblem | null {
  if (validateSchema(document)) return null;
  const error = pickMostHelpfulError(validateSchema.errors ?? []);
  return error ? toSchemaProblem(error) : null;
}
