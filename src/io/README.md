# io

Reading and writing `.dxh` files. Pure functions with no browser APIs, so they run in
tests and can move into a Web Worker for large files.

Reading (`readDxh.ts`) never throws. It runs these checks in order and stops at the first
problem, returning where it is in the file:

1. `parseJsonText.ts`: strict JSON (no comments or trailing commas). A missing comma or
   bracket is reported on the line where it belongs, not the line after.
2. `migrations/migrations.ts`: upgrades older format versions step by step and refuses
   files from a newer DXH Studio.
3. `validateDxh.ts`: checks against `schema/dxh.schema.json` with Ajv. A misspelled
   property is reported as unknown (pointing at the typo), not as missing.
4. `checkReferences.ts`: links the schema cannot express (page layers exist, parents exist,
   IDs match their keys).

`describeReadProblem.ts` turns a problem into the error code and the plain "Line N …"
sentence from `ui/messages.ts`. `locateJsonPath.ts` finds the line of any field.

Writing (`writeDxh.ts`) produces pretty-printed JSON with a final newline. Save with
versions adds the saved versions at the end; reading returns them apart from the
document. `fileVersions.ts` moves them between the file and the app's version store.
FORMAT.md describes the format for people and AI tools.
