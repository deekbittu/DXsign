# The .dxh file format

A `.dxh` file is a DXH Studio design or whiteboard. It is plain UTF-8 JSON, pretty-printed
with two-space indentation, so people and AI tools can read and edit it with any text
editor. The exact rules are published as a JSON Schema in
[`schema/dxh.schema.json`](schema/dxh.schema.json). This page explains them in words.

## Rules for editing by hand or with an AI tool

- Strict JSON: property names and text in double quotes, commas between items, no
  trailing commas, no comments.
- Keep every `id` unchanged. Other parts of the file refer to layers by their ID.
- Every ID starts with its kind: `doc_`, `page_`, `node_`, `asset_`, followed by letters,
  digits, `_` or `-`. New IDs only need to be unique within the file.
- No binary data except base64 images in `assets`.
- When DXH Studio opens a file it checks it. If something is wrong, it shows the line number
  and what to fix, and does not change the file.

## Top level

| Property        | Type          | Meaning                                                  |
| --------------- | ------------- | -------------------------------------------------------- |
| `formatVersion` | number        | Format version. The current version is `12`.             |
| `type`          | text          | `"design"` for design files, `"board"` for whiteboards.  |
| `id`            | text          | The document's ID, for example `"doc_V1StGXR8Z5jdHi6B"`. |
| `name`          | text          | The document's name.                                     |
| `pages`         | list of pages | Pages in order. There is always at least one.            |
| `nodes`         | object        | Every layer in the file, keyed by layer ID.              |
| `assets`        | object        | Images and other binary assets, keyed by asset ID.       |

An optional `"$schema"` property may point to the schema file so editors can check it.

## Pages

| Property   | Type        | Meaning                                           |
| ---------- | ----------- | ------------------------------------------------- |
| `id`       | text        | Page ID, starting with `page_`.                   |
| `name`     | text        | Page name shown in DXH Studio.                    |
| `childIds` | list of IDs | Top-level layers on the page, from back to front. |

## Layers (`nodes`)

Layers are kept in one flat object instead of being nested. Each layer says which page,
frame or group contains it with `parentId`, and pages, frames and groups list their
children in order, back to front, with `childIds`. A layer's parent must be a page, a
frame or a group.

### Every layer

| Property         | Type       | Meaning                                                              |
| ---------------- | ---------- | -------------------------------------------------------------------- |
| `id`             | text       | Layer ID, starting with `node_`. Must match its key.                 |
| `type`           | text       | `frame`, `group`, `rectangle`, `ellipse`, `polygon`, `star`, `line`, |
|                  |            | `vector`, `text`.                                                    |
| `name`           | text       | Layer name shown in the layers panel.                                |
| `parentId`       | text       | ID of the page or frame that contains it.                            |
| `x`, `y`         | number     | Position of the top-left corner, relative to the parent frame        |
|                  |            | (or to the page for top-level layers), before rotation.              |
| `width`          | number     | Width, 0 or more.                                                    |
| `height`         | number     | Height, 0 or more.                                                   |
| `rotation`       | number     | Degrees clockwise around the center (DXH Studio saves -180–180).     |
| `visible`        | true/false | Hidden layers are not drawn and can't be clicked.                    |
| `locked`         | true/false | Locked layers are drawn but can't be selected on the canvas.         |
| `opacity`        | number     | 0 (invisible) to 1 (solid). Applies to the layer and its content.    |
| `blendMode`      | text       | How the layer mixes with what is under it (see below).               |
| `fills`          | list       | Fills, drawn bottom to top.                                          |
| `strokes`        | list       | Strokes (outlines), drawn bottom to top over the fills.              |
| `effects`        | list       | Shadows and blurs.                                                   |
| `isMask`         | true/false | Optional. When true, the layer is not drawn; layers above it in the  |
|                  |            | same parent show only inside its shape. Missing means false.         |
| `constraints`    | object     | Optional. How the layer follows its frame when the frame is resized: |
|                  |            | `{ "horizontal": left/right/left-right/center/scale, "vertical":     |
|                  |            | top/bottom/top-bottom/center/scale }`. Missing means left and top.   |
| `layoutSizing`   | object     | Optional. `{ "horizontal", "vertical" }`, each `fixed`, `hug` (an    |
|                  |            | Auto Layout frame fits its content) or `fill` (a layer in an Auto    |
|                  |            | Layout frame shares the free space). Missing means fixed.            |
| `exportSettings` | array      | Optional. Files to make when the layer is exported, each             |
|                  |            | `{ "format": "png"/"jpg"/"svg"/"pdf", "scale": 1 to 4, "suffix" }`.  |
|                  |            | `suffix` is added to the layer name, such as `"@2x"`. Missing means  |
|                  |            | one PNG at 1x.                                                       |

`blendMode` is one of `normal`, `darken`, `multiply`, `color-burn`, `lighten`, `screen`,
`color-dodge`, `overlay`, `soft-light`, `hard-light`, `difference`, `exclusion`, `hue`,
`saturation`, `color` or `luminosity`.

### Shapes

| Type        | Extra properties                                                       |
| ----------- | ---------------------------------------------------------------------- |
| `rectangle` | `cornerRadius`: rounds all four corners, 0 or more.                    |
| `ellipse`   | None. The ellipse fills the layer's box.                               |
| `polygon`   | `pointCount` (3 or more corners), `cornerRadius`.                      |
| `star`      | `pointCount` (3 or more points), `innerRadius` (0 to 1, how deep the   |
|             | notches go), `cornerRadius`.                                           |
| `line`      | `startCap`, `endCap`: `"none"` or `"arrow"`. A line runs from its left |
|             | edge to its right edge along the middle, so `width` is its length, its |
|             | `height` is 0 and `rotation` turns it. It is drawn by its strokes.     |

### Vector (`"type": "vector"`)

Everything a shape has (fills, strokes, effects), plus:

| Property   | Type | Meaning                                                     |
| ---------- | ---- | ----------------------------------------------------------- |
| `paths`    | list | Paths, each `{ "points": [...], "closed": true/false }`.    |
| `fillRule` | text | `nonzero` or `evenodd`: how overlapping paths fill (holes). |

Each point is `{ "x", "y" }` with optional `handleIn` and `handleOut` (each `{ "x", "y" }`).
Points and handles are in the layer's own box: 0, 0 is its top-left corner and the box is
`width` × `height`. A point without handles is a sharp corner; a segment between two
points is curved when either end has a handle (a cubic Bézier curve through `handleOut`
of the first point and `handleIn` of the next). A closed path joins its last point back
to its first. Open paths are not filled and their strokes are always centered. Resizing
the layer scales its points. DXH Studio keeps the box tight around the paths when points
are edited.

### Text (`"type": "text"`)

Everything a shape has, plus:

| Property        | Type       | Meaning                                                       |
| --------------- | ---------- | ------------------------------------------------------------- |
| `characters`    | text       | The text. `\n` starts a new line.                             |
| `fontFamily`    | text       | Font family name, such as `"IBM Plex Sans"`.                  |
| `fontWeight`    | number     | 100 (thin) to 900 (black); 400 is regular, 700 bold.          |
| `italic`        | true/false | Use the family's italic.                                      |
| `fontSize`      | number     | Size in pixels, more than 0.                                  |
| `lineHeight`    | number     | Line height in pixels, or `null` for the font's own.          |
| `letterSpacing` | number     | Extra space after each letter in pixels; may be negative.     |
| `textAlign`     | text       | `left`, `center`, `right` or `justify`.                       |
| `verticalAlign` | text       | `top`, `middle` or `bottom`: where text sits in a taller box. |
| `sizing`        | text       | `auto-width`, `auto-height` or `fixed` (see below).           |

`auto-width` boxes are as wide as their longest line and as tall as the text; `auto-height`
boxes keep their width, wrap the text and are as tall as it; `fixed` boxes keep both sides,
and text may run past them. DXH Studio updates `width` and `height` of auto-sized boxes
whenever the text or its font changes. The layer's fills color the letters; strokes are
drawn centered on the letters' edges; drop shadows follow the letters (inner shadows and
spread don't apply to text). When `fontFamily` isn't available, the text is shown in IBM
Plex Sans and DXH Studio offers to replace the font.

### Masks

A layer with `"isMask": true` hides itself and clips every layer above it in the same
parent (the page, a frame or a group) to its shape. DXH Studio's Use as mask command
puts the selected layers in a group named "Mask group" and marks the bottom one as the
mask, so the mask only affects that group.

### Frame (`"type": "frame"`)

Everything a rectangle has, plus:

| Property      | Type                 | Meaning                                            |
| ------------- | -------------------- | -------------------------------------------------- |
| `clipContent` | true/false           | Hides the parts of child layers outside the frame. |
| `childIds`    | list of IDs          | Layers inside the frame, from back to front.       |
| `layoutGrids` | list of layout grids | Column, row or square guides drawn over the frame. |
| `autoLayout`  | object (optional)    | The frame places its children itself (see below).  |

With `autoLayout`, the frame places its visible children in `childIds` order, like CSS
flexbox: `{ "direction": "horizontal" or "vertical", "gap", "padding": { "top", "right",
"bottom", "left" }, "wrap", "primaryAlign": start/center/end/space-between,
"counterAlign": start/center/end }`. `wrap` starts new rows when a horizontal layout runs
out of width. The saved positions and sizes of the children are the laid-out ones, so a
reader that ignores `autoLayout` still draws the design correctly.

### Sticky notes (boards)

On a board (`"type": "board"`), a sticky note is a frame with a `sticky` property:

| Property        | Type           | Meaning                                                              |
| --------------- | -------------- | -------------------------------------------------------------------- |
| `sticky.color`  | text           | `yellow`, `orange`, `red`, `pink`, `violet`, `blue`, `teal`, `green` |
| `sticky.author` | text, optional | Who wrote the note. Missing when no name was set.                    |

The frame's first child is a text layer with the note's text; when `author` is set, its
second child is a text layer with the author's name. DXH Studio places both and picks the
largest text size (32 down to 8) that fits whenever the note or its text changes, so a
reader that ignores `sticky` still draws the note correctly. The frame's fill is the
note's paper color.

### Board shapes (boards)

A board shape is a frame with `boardShape: { "shape": ... }`, where the shape is
`rectangle`, `rounded`, `ellipse`, `diamond`, `triangle` or `bubble` (speech bubble). The
frame has no fill of its own. Its first child draws the outline (a rectangle, ellipse,
polygon or vector with the fill and border) and its second child is the text. DXH Studio
sizes the outline to the frame and fits the text inside (24 down to 8) after every change.

### Connectors (boards)

A connector is a group with a `connector` property:

| Property     | Type       | Meaning                                                                    |
| ------------ | ---------- | -------------------------------------------------------------------------- |
| `start`      | end        | `{ "nodeId", "side" }` to attach to a layer, or `{ "x", "y" }` on the page |
| `end`        | end        | The same, for the other end.                                               |
| `route`      | text       | `straight`, `elbow` or `curved`                                            |
| `startArrow` | true/false | Draws an arrowhead at the start.                                           |
| `endArrow`   | true/false | Draws an arrowhead at the end.                                             |
| `label`      | text       | Text in the middle of the line; empty for none.                            |

`side` is `top`, `right`, `bottom`, `left` or `auto` (the side facing the other end). The
group's children (the line, arrowheads and label) are rebuilt from these settings whenever
the connector or a layer it attaches to changes, so the connector follows moved layers.
When an attached layer is deleted, that end becomes a free point where it was.

### Sections, stamps and ink (boards)

A section is a frame with `section: { "color": "#rrggbb" }`. Its name is the title shown
above it, and the elements inside it are its children, so they move with it. Its fill is
the same color, see-through.

A stamp is a round frame with `stamp: { "kind": ..., "author": ... }`. `kind` is
`thumbsUp`, `heart`, `star`, `check`, `question` or `plusOne`; `author` is the name from
Settings and is left out when none was set. The frame's only child draws the symbol.

Freehand ink is a vector layer with `ink: { "brush": "marker" | "highlighter" }`, drawn
with round ends. Highlighter ink is see-through and kept at the back of its parent.

### Tables and votes (boards)

A table is a frame with `boardTable: { "rows": n, "columns": n }`. Its children are its
cells, row by row; each cell is a frame with `tableCell: { "row": i, "column": i }`
(counted from 0) holding one text layer. The first row is the header. Cells are laid out
evenly to fill the table whenever it changes.

Sticky notes and shapes can have `votes`: a list with the voter's name once for each
vote. An empty or missing list means no votes. The timer and the voting settings are kept
in the app, not in files.

### Group (`"type": "group"`)

| Property   | Type        | Meaning                                  |
| ---------- | ----------- | ---------------------------------------- |
| `childIds` | list of IDs | Layers in the group, from back to front. |

A group holds layers together so they move, resize and hide as one. Its box always fits
its children exactly: DXH Studio refits it whenever a child changes, and removes a group
that becomes empty. Children's positions are relative to the group's top-left corner. A
group draws nothing itself: its `fills`, `strokes` and `effects` are empty lists, and its
`opacity` applies to everything inside it.

### Fills

Every fill has `type`, `opacity` (0 to 1) and `visible` (hidden fills are kept but not
drawn).

| Type               | Extra properties                                                 |
| ------------------ | ---------------------------------------------------------------- |
| `solid`            | `color`: hex color such as `"#0e9f9a"`.                          |
| `linear`, `radial` | `stops`: list of `{ "position": 0 to 1, "color", "opacity" }`.   |
|                    | `from`, `to`: `{ "x", "y" }` from 0 to 1 across the layer's box. |
|                    | A radial gradient is centered on `from` and reaches `to`.        |
| `image`            | `assetId`: the image in `assets`. `scaleMode`: `fill` (cover,    |
|                    | cropped), `fit` (whole image), `stretch` or `tile`.              |

### Strokes

`{ "color", "opacity", "visible", "weight", "align" }`. `weight` is the width in pixels,
and `align` is `inside`, `center` or `outside` the layer's edge (lines are always centered).

### Effects

| Type                            | Properties                                                   |
| ------------------------------- | ------------------------------------------------------------ |
| `drop-shadow`, `inner-shadow`   | `color`, `opacity`, `x`, `y` (offset), `blur`, `spread`,     |
|                                 | `visible`.                                                   |
| `layer-blur`, `background-blur` | `radius`, `visible`. A background blur blurs what is behind  |
|                                 | the layer, so it shows when the layer's fill is see-through. |

### Layout grids

Columns and rows: `{ "type": "columns" or "rows", "count", "gutter", "margin", "color",
"opacity", "visible" }`. Square grid: `{ "type": "grid", "size", "color", "opacity",
"visible" }`. Sizes are in pixels.

## Styles, variables and components

`styles` maps style IDs to named styles: `{ "id", "name", "type": "fill", "paints" }`,
`{ ..., "type": "text", "text": { "fontFamily", "fontWeight", "italic", "fontSize",
"lineHeight", "letterSpacing" } }` or `{ ..., "type": "effect", "effects" }`.

`variables` is `{ "modes": [{ "id", "name" }], "variables": { id: { "id", "name", "type":
"color" or "number", "values": { modeId: value } } } }`. The first mode is the default.

Layers may add:

| Property         | Meaning                                                                       |
| ---------------- | ----------------------------------------------------------------------------- |
| `styleIds`       | `{ "fill", "text", "effect" }`: styles the layer uses.                        |
| `bindings`       | `{ "fill", "stroke", "opacity", "cornerRadius", "width", "height", "gap",     |
|                  | "padding" }`: variables that drive those fields (fill and stroke mean the     |
|                  | first fill's or stroke's color).                                              |
| `variableModeId` | Frames only: the mode for the frame and everything in it.                     |
| `component`      | Frames only: `{ "properties": [...] }` marks a component. Each property is    |
|                  | `{ "id", "name", "type": "boolean" or "text", "defaultValue", "targetIds" }`. |
| `componentSet`   | Frames only: `true` for a frame holding variants named like                   |
|                  | `"Size=Large, State=Hover"`.                                                  |
| `instance`       | Frames only: `{ "componentId", "overrides", "propertyValues" }`.              |
| `sourceId`       | In an instance: the component layer this layer copies.                        |

Linked values are always copied into the layers' own fields, and an instance's layers are
saved as full copies (with IDs made from the instance ID and the component layer's ID).
A reader that ignores styles, variables and components still draws the design correctly.

## Handoff

| Where              | Property      | Meaning                                                                                                |
| ------------------ | ------------- | ------------------------------------------------------------------------------------------------------ |
| Top-level frame    | `readyForDev` | `{ "markedAt": ISO date and time }` when the design is finished and can be built; missing: not marked. |
| Frame, group, text | `dataBinding` | `{ "role", "name", "sample"? }` for the React project export; missing: not marked.                     |

`dataBinding.role` is `list` (a frame or group whose rows repeat over data), `item` (the
row of a list that repeats; without one, the front-most child is used), `form` (a frame
or group sent as a form) or `field` (a text layer inside a row or form that shows or
takes one value). `name` is the name in code, such as "Orders" or "email". `sample`,
for fields only, is the kind of made-up value the sample data uses: `text`, `name`,
`email`, `phone`, `company`, `address`, `date`, `amount`, `number` or `status`.

Imported sample data is kept at the top of the file as `sampleData`: an object keyed by
list name, each a list of records mapping field names to text, such as
`{ "Orders": [{ "customer": "Ada", "amount": "$12.00" }] }`. Lists without imported
records show made-up ones. Readers that don't use it can ignore the field.

The export queue is kept in the app on each computer and is never written to the file.

Saved versions are kept in the app too. File > Save with versions also writes them at the
top of the file as `versions`: a list of `{ "id", "name", "savedAt", "document" }`, where
`document` is the whole document as it was, in the format version it was saved with (it
is upgraded when compared). Readers that don't use versions can ignore the field.

## Prototype

All prototype fields are optional; a reader that ignores them still draws the design.

| Where                | Property         | Meaning                                                                                                                                                       |
| -------------------- | ---------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Any layer            | `reactions`      | Prototype links from this layer (see below).                                                                                                                  |
| Layer inside a frame | `scrollBehavior` | `scrolls` (the default) or `fixed`: stays put while the frame scrolls.                                                                                        |
| Frame                | `scrolling`      | `none` (the default), `horizontal`, `vertical` or `both`.                                                                                                     |
| Frame                | `overlay`        | How the frame shows as an overlay: `{ "position": center/top/bottom/manual, "x", "y", "closeOnOutsideClick", "background": { "color", "opacity" } or null }`. |
| Page                 | `flows`          | Start flows, each `{ "id", "name", "startFrameId" }`.                                                                                                         |
| Page                 | `presentation`   | `{ "device": { "width", "height" } or null, "background" }`.                                                                                                  |

Each link is `{ "id", "trigger", "action", "transition" }`:

- `trigger`: `{ "type": "click" }`, `"hover"` or `"press"` (last while the pointer is over
  or down on the layer), `{ "type": "delay", "delayMs": 800 }` or
  `{ "type": "key", "key": "ArrowRight" }` (a KeyboardEvent key).
- `action`: `{ "type": "navigate", "destinationId": "node_…" }`; the same shape for
  `open-overlay`, `swap-overlay` and `scroll-to`; `{ "type": "close-overlay" }`,
  `{ "type": "back" }`, or `{ "type": "open-url", "url": "https://…" }`.
- `transition`: `{ "type", "direction", "durationMs", "easing" }`. `type` is `instant`,
  `dissolve`, `smart-animate`, `move-in`, `move-out`, `push`, `slide-in` or `slide-out`;
  `direction` (`left`, `right`, `up`, `down`) is for move, push and slide. `easing` is
  `{ "type": "linear" / "ease-in" / "ease-out" / "ease-in-out" }` or
  `{ "type": "custom", "curve": [x1, y1, x2, y2] }` as in CSS `cubic-bezier`.

```json
"reactions": [
  {
    "id": "link_4Fq2",
    "trigger": { "type": "click" },
    "action": { "type": "navigate", "destinationId": "node_checkout" },
    "transition": { "type": "instant", "durationMs": 300, "easing": { "type": "ease-out" } }
  }
]
```

DXH Studio removes links and flows whose target layer no longer exists when it saves a
change, so a link never points at a missing layer.

## Assets

| Property   | Type | Meaning                                                                    |
| ---------- | ---- | -------------------------------------------------------------------------- |
| `id`       | text | Asset ID, starting with `asset_`. Must match its key.                      |
| `name`     | text | Original file name.                                                        |
| `mimeType` | text | For example `"image/png"`.                                                 |
| `data`     | text | The asset as base64, when it is embedded in the file (the default).        |
| `path`     | text | Relative path, such as `"Poster_assets/photo.png"`, when saved separately. |

Each asset has either `data` or `path`, never both.

## Example

```json
{
  "formatVersion": 4,
  "type": "design",
  "id": "doc_V1StGXR8Z5jdHi6B",
  "name": "Poster",
  "pages": [{ "id": "page_4f90d13a42Ab9C7e", "name": "Page 1", "childIds": ["node_card"] }],
  "nodes": {
    "node_card": {
      "id": "node_card",
      "type": "frame",
      "name": "Card",
      "parentId": "page_4f90d13a42Ab9C7e",
      "x": 0,
      "y": 0,
      "width": 360,
      "height": 240,
      "rotation": 0,
      "visible": true,
      "locked": false,
      "opacity": 1,
      "blendMode": "normal",
      "fills": [{ "type": "solid", "color": "#ffffff", "opacity": 1, "visible": true }],
      "strokes": [],
      "effects": [
        {
          "type": "drop-shadow",
          "color": "#000000",
          "opacity": 0.25,
          "x": 0,
          "y": 4,
          "blur": 4,
          "spread": 0,
          "visible": true
        }
      ],
      "cornerRadius": 8,
      "clipContent": true,
      "childIds": ["node_badge"],
      "layoutGrids": []
    },
    "node_badge": {
      "id": "node_badge",
      "type": "rectangle",
      "name": "Badge",
      "parentId": "node_card",
      "x": 24,
      "y": 24,
      "width": 80,
      "height": 32,
      "rotation": 0,
      "visible": true,
      "locked": false,
      "opacity": 1,
      "blendMode": "normal",
      "fills": [
        {
          "type": "linear",
          "stops": [
            { "position": 0, "color": "#0e9f9a", "opacity": 1 },
            { "position": 1, "color": "#0b6f6c", "opacity": 1 }
          ],
          "from": { "x": 0, "y": 0.5 },
          "to": { "x": 1, "y": 0.5 },
          "opacity": 1,
          "visible": true
        }
      ],
      "strokes": [
        { "color": "#ffffff", "opacity": 1, "visible": true, "weight": 1, "align": "inside" }
      ],
      "effects": [],
      "cornerRadius": 16
    }
  },
  "assets": {}
}
```

## Versions and upgrades

`formatVersion` changes whenever the format changes. Every change comes with a migration,
so DXH Studio always opens files made by older versions and upgrades them when they are saved
again. A file from a newer DXH Studio is not opened (DXH-FILE-004) so nothing in it is lost.

| Version | Changes                                                                                                                                                                                                                           |
| ------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1       | First version.                                                                                                                                                                                                                    |
| 2       | Frames and rectangles with position, size, rotation, fills and layout grids.                                                                                                                                                      |
|         | Version 1 layers open as frames (if they were frames) or rectangles at 0, 0.                                                                                                                                                      |
| 3       | Ellipse, polygon, star and line layers; gradient and image fills; strokes;                                                                                                                                                        |
|         | shadows and blurs; blend modes. Version 2 layers get `blendMode: "normal"`                                                                                                                                                        |
|         | and no strokes or effects.                                                                                                                                                                                                        |
| 4       | Group layers. Version 3 files have no groups and open unchanged.                                                                                                                                                                  |
| 5       | Vector layers and masks (`isMask`). Version 4 files open unchanged.                                                                                                                                                               |
| 6       | Text layers. Version 5 files open unchanged.                                                                                                                                                                                      |
| 7       | Constraints, layout sizing and Auto Layout. Version 6 files open unchanged.                                                                                                                                                       |
| 8       | Styles, variables and components. Version 7 files get empty `styles` and a                                                                                                                                                        |
|         | `variables` set with one Default mode.                                                                                                                                                                                            |
| 9       | Export settings on layers (`exportSettings`). Version 8 files open unchanged.                                                                                                                                                     |
| 10      | Prototype links, scrolling, overlays, flows and presentation settings. Version 9 files open unchanged.                                                                                                                            |
| 11      | Handoff: Ready for dev marks (`readyForDev`), saved versions (`versions`), data marks (`dataBinding`) and sample data (`sampleData`). Version 10 files open unchanged.                                                            |
| 12      | Whiteboards: sticky notes (`sticky`), shapes (`boardShape`), connectors (`connector`), sections (`section`), stamps (`stamp`), ink (`ink`), tables (`boardTable`, `tableCell`), votes (`votes`). Version 11 files open unchanged. |
