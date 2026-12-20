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
| `formatVersion` | number        | Format version. The current version is `2`.              |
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

Layers are kept in one flat object instead of being nested. Each layer says which page or
frame contains it with `parentId`, and pages and frames list their children in order,
back to front, with `childIds`. A layer's parent must be a page or a frame.

### Every layer

| Property   | Type       | Meaning                                                           |
| ---------- | ---------- | ----------------------------------------------------------------- |
| `id`       | text       | Layer ID, starting with `node_`. Must match its key.              |
| `type`     | text       | `"frame"` or `"rectangle"` (more types arrive later in Phase 1).  |
| `name`     | text       | Layer name shown in the layers panel.                             |
| `parentId` | text       | ID of the page or frame that contains it.                         |
| `x`, `y`   | number     | Position of the top-left corner, relative to the parent frame     |
|            |            | (or to the page for top-level layers), before rotation.           |
| `width`    | number     | Width, 0 or more.                                                 |
| `height`   | number     | Height, 0 or more.                                                |
| `rotation` | number     | Degrees clockwise around the center (DXH Studio saves -180–180).  |
| `visible`  | true/false | Hidden layers are not drawn and can't be clicked.                 |
| `locked`   | true/false | Locked layers are drawn but can't be selected on the canvas.      |
| `opacity`  | number     | 0 (invisible) to 1 (solid). Applies to the layer and its content. |

### Rectangle (`"type": "rectangle"`)

| Property       | Type          | Meaning                             |
| -------------- | ------------- | ----------------------------------- |
| `fills`        | list of fills | Drawn bottom to top.                |
| `cornerRadius` | number        | Rounds all four corners, 0 or more. |

### Frame (`"type": "frame"`)

Everything a rectangle has, plus:

| Property      | Type                 | Meaning                                            |
| ------------- | -------------------- | -------------------------------------------------- |
| `clipContent` | true/false           | Hides the parts of child layers outside the frame. |
| `childIds`    | list of IDs          | Layers inside the frame, from back to front.       |
| `layoutGrids` | list of layout grids | Column, row or square guides drawn over the frame. |

### Fills

| Property  | Type       | Meaning                                 |
| --------- | ---------- | --------------------------------------- |
| `type`    | text       | `"solid"` (gradients and images later). |
| `color`   | text       | Hex color such as `"#0e9f9a"`.          |
| `opacity` | number     | 0 to 1.                                 |
| `visible` | true/false | Hidden fills are kept but not drawn.    |

### Layout grids

Columns and rows: `{ "type": "columns" or "rows", "count", "gutter", "margin", "color",
"opacity", "visible" }`. Square grid: `{ "type": "grid", "size", "color", "opacity",
"visible" }`. Sizes are in pixels.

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
  "formatVersion": 2,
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
      "fills": [{ "type": "solid", "color": "#ffffff", "opacity": 1, "visible": true }],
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
      "fills": [{ "type": "solid", "color": "#0e9f9a", "opacity": 1, "visible": true }],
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

| Version | Changes                                                                      |
| ------- | ---------------------------------------------------------------------------- |
| 1       | First version.                                                               |
| 2       | Frames and rectangles with position, size, rotation, fills and layout grids. |
|         | Version 1 layers open as frames (if they were frames) or rectangles at 0, 0. |
