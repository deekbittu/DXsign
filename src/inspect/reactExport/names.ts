// Names for the exported React project: component and type names in PascalCase,
// variables in camelCase, CSS classes and routes in kebab-case. A registry keeps names
// unique within one file or project by adding a number ("card", "card-2").
import { camelName, kebabName } from '../code/codeShared';

/** Words TypeScript reserves, which can't be variable names. */
const RESERVED = new Set([
  'break',
  'case',
  'catch',
  'class',
  'const',
  'continue',
  'default',
  'delete',
  'do',
  'else',
  'enum',
  'export',
  'extends',
  'false',
  'finally',
  'for',
  'function',
  'if',
  'import',
  'in',
  'new',
  'null',
  'return',
  'super',
  'switch',
  'this',
  'throw',
  'true',
  'try',
  'typeof',
  'var',
  'void',
  'while',
  'with',
  'let',
  'static',
  'yield',
  'await',
  'item',
  'index',
  'event',
]);

/** "order summary" becomes "OrderSummary"; names starting with a digit get a prefix. */
export function pascalName(name: string, fallback: string): string {
  const camel = camelName(name);
  const pascal = camel.charAt(0).toUpperCase() + camel.slice(1);
  if (pascal === '') return fallback;
  return /^\d/.test(pascal) ? `${fallback}${pascal}` : pascal;
}

/** A camelCase name that is a valid, unreserved variable name. */
export function variableName(name: string, fallback: string): string {
  const camel = camelName(name);
  if (camel === '' || /^\d/.test(camel)) return `${fallback}${pascalName(name, '')}`;
  return RESERVED.has(camel) ? `${camel}Value` : camel;
}

export function className(name: string, fallback: string): string {
  const kebab = kebabName(name);
  return kebab === '' || /^\d/.test(kebab) ? `${fallback}-${kebab}`.replace(/-$/, '') : kebab;
}

/** Hands out names, adding "2", "3" ... (with a separator) when a name is taken. */
export class NameRegistry {
  private readonly used = new Set<string>();

  constructor(private readonly separator = '') {}

  take(name: string): string {
    let candidate = name;
    for (let copy = 2; this.used.has(candidate.toLowerCase()); copy += 1) {
      candidate = `${name}${this.separator}${String(copy)}`;
    }
    this.used.add(candidate.toLowerCase());
    return candidate;
  }
}

/** Text as a JavaScript string literal, safe inside JSX braces and attributes. */
export function jsString(text: string): string {
  return JSON.stringify(text).replace(/</g, '\\u003c');
}

/** Text that can sit in JSX as it is, without braces. */
const PLAIN_JSX = /^[^"\\{}<>&\n]*$/;

/** A JSX attribute: name="value", or name={'...'} when the value needs escaping. */
export function jsxAttribute(name: string, value: string): string {
  return PLAIN_JSX.test(value) ? `${name}="${value}"` : `${name}={${jsString(value)}}`;
}

/** JSX element content: plain text when safe, otherwise a string expression. */
export function jsxText(value: string): string {
  return PLAIN_JSX.test(value) && value.trim() === value && value !== ''
    ? value
    : `{${jsString(value)}}`;
}
