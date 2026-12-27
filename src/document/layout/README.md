# document/layout

Align, distribute, constraints and Auto Layout. Everything here is pure: it takes layers
and returns new layers or position changes, and never touches the editor or the renderer.

| File                    | Job                                                                 |
| ----------------------- | ------------------------------------------------------------------- |
| `align.ts`              | Align and distribute changes, in page space                         |
| `constraints.ts`        | Where a child goes when its plain frame is resized                  |
| `autoLayout.ts`         | The Auto Layout engine: gap, padding, alignment, wrap, hug and fill |
| `settleLayout.ts`       | Runs after every edit and keeps constraints and layouts up to date  |
| `layoutSizing.ts`       | Hug and fill become fixed when sized by hand; which modes apply     |
| `autoLayoutCommands.ts` | Add Auto Layout, wrap layers in an Auto Layout frame, remove it     |

`settleLayout` is called by `editCommand` and `previewNodeChanges`, so no command needs
to think about layout. Constraints start from the layers as they were before the edit,
which makes settling twice harmless.
