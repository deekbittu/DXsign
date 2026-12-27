# document/components

Components, instances and variants. A component is a frame with `component`; an instance
is a frame with `instance`, whose layers are saved copies of the component's layers.

| File                   | Job                                                           |
| ---------------------- | ------------------------------------------------------------- |
| `instanceTree.ts`      | Copy IDs, overridable fields, finding owners                  |
| `instanceSync.ts`      | After every edit, rebuilds instances; records hand edits      |
| `componentCommands.ts` | Create component, insert, detach, reset, properties, variants |
| `variants.ts`          | Reading "Name=Value" variant names, options, switching        |

A copy's ID is the instance ID joined to the component layer's ID, so rebuilding gives
the same IDs every time and undo stays exact. A copy takes the component layer's values,
then the instance's overrides, then its property values. Nested instances keep their
own overrides and are rebuilt from their own components.
