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
| `formatVersion` | number        | Format version. The current version is `1`.              |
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
layer contains it with `parentId`, and pages (and later, groups and frames) list their
children in order with `childIds`. Every layer has:

| Property   | Type | Meaning                                                |
| ---------- | ---- | ------------------------------------------------------ |
| `id`       | text | Layer ID, starting with `node_`. Must match its key.   |
| `type`     | text | The kind of layer, such as `"frame"` or `"rectangle"`. |
| `name`     | text | Layer name shown in the layers panel.                  |
| `parentId` | text | ID of the page or layer that contains it.              |

Each layer type adds its own properties with clear names (for example `fill`,
`cornerRadius`, `autoLayout`). They are documented here as each layer type is added.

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
  "formatVersion": 1,
  "type": "design",
  "id": "doc_V1StGXR8Z5jdHi6B",
  "name": "Poster",
  "pages": [{ "id": "page_4f90d13a42Ab9C7e", "name": "Page 1", "childIds": [] }],
  "nodes": {},
  "assets": {}
}
```

## Versions and upgrades

`formatVersion` changes whenever the format changes. Every change comes with a migration,
so DXH Studio always opens files made by older versions and upgrades them when they are saved
again. A file from a newer DXH Studio is not opened (DXH-FILE-004) so nothing in it is lost.

| Version | Changes        |
| ------- | -------------- |
| 1       | First version. |
