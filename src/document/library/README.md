# document/library

Styles and variables of a design.

| File                 | Job                                                            |
| -------------------- | -------------------------------------------------------------- |
| `libraryTypes.ts`    | Style, variable and mode types; the fields variables can drive |
| `libraryCommands.ts` | Create, change, delete, link and unlink; modes                 |
| `variableValues.ts`  | Which mode applies to a layer; reading and writing fields      |
| `syncLibrary.ts`     | After every edit, copies values into linked layers             |

Rules: a changed style or variable updates every linked layer; a newly linked layer
takes the value; a linked field edited by hand unlinks that style or variable.
Variables run before styles, so linking a fill variable detaches a fill style.
