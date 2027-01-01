# ui/inspect

The Inspect mode panel on the right.

- `InspectPanel.tsx` shows the empty state until a layer is selected, then the layer's
  size and position and the space to the layer being measured to. With several layers
  selected it asks for one.
- `ValueRow.tsx` is one read-only value: its name and the value in the code font.
