# ui/prototype

The Prototype mode parts of the right panel, and the presentation view.

- `ModeSwitch.tsx` is the Design / Prototype / Inspect switch at the top of the right
  panel (also Shift+E and Shift+I).
- `PrototypePanel.tsx` shows the selected layer's links, the + button that adds a Back
  link, and an empty state that explains how to make a link.
- `ReactionEditor.tsx` is one link: its summary in plain words, a remove button, and the
  fields below.
- `TriggerFields.tsx` is "When": the trigger picker, the delay and the key field, which
  records the next key pressed in it (Tab and Escape keep their usual job).
- `ActionFields.tsx` is "Then": the action picker (actions with nothing to point at are
  left out), the destination or layer, and the web address, checked when the field is
  left.
- `TransitionFields.tsx` is the link's Animation: kind, direction, duration, easing and
  the custom curve's four points.
- `ScrollFields.tsx` is the frame's scroll direction and a layer's "stay in place" box.
- `FlowsSection.tsx` lists the page's start flows (rename, remove) and adds one for the
  selected frame.
- `OverlayFields.tsx` edits the overlay settings saved on the overlay frame.
- `PresentButton.tsx` is the play button in the top bar.
- `PresentationView.tsx` covers the window while the prototype plays; it mounts the
  player canvas and runs delay links for what is on screen.
- `PresentationControls.tsx` is the bar above it: restart, back, start flow, device size (saved on
  the page, undoable), full screen and leave.
