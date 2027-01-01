# prototype

Prototyping: links from layers to frames, and the presentation view that plays them. Everything the prototype needs is saved in the document, so links open,
save and undo like any other change.

- `model/reactionTypes.ts` describes the saved data: a link (reaction) is one trigger, one
  action and one transition; frames can scroll and open as overlays; pages have start
  flows and presentation settings. `FORMAT.md` documents the same fields.
- `model/reactionCommands.ts` adds, changes and removes links as undoable commands, each
  link found by its stable ID. `model/reactionDefaults.ts` is the link a new connection
  starts with: on click, navigate, instant.
- `model/reactionCleanup.ts` runs inside every command (through `settleDocument`): when
  layers are deleted, links to them and flows starting at them are removed in the same
  step, so undo brings both back. `countLinksTo` lets the delete action say how many links
  went with the layers.
- `model/reactionEdits.ts` switches a link's trigger or action and fills in what the new
  type needs (a delay, a key, a destination), lists the frames a layer can link to and the
  layers it can scroll to, and checks web addresses (https, http, mailto only).
- `model/reactionText.ts` turns a link into plain words for the panel, such as
  "On click: Navigate to Checkout".
- `editing/prototypeMode.ts` (Zustand) holds the editor mode (Design, Prototype or
  Inspect) and the link being dragged. Shift+E, Shift+I or the switch at the top of the
  right panel changes mode.
- `editing/linkGeometry.ts` works out where links start (the middle of the layer's right
  edge), where they end (the near side of the target frame) and which top-level frame a
  dragged link is over. A layer can't link to the frame it sits in.
- `editing/linkDragSession.ts` is the move tool's session for dragging the dot on the
  selected layer; releasing over a frame adds a link.
- `overlays/drawLinks.ts` draws the links as curved arrows (the selected layer's
  stronger), the dot, and the link being dragged with its target outlined.

In Prototype mode the selection has no resize or rotate handles, so the dot is easy to
grab; layers can still be selected and moved.

## Presentation player

- `player/playerState.ts` is what is on screen (one screen and open overlays) plus the
  history Back uses; `applyAction` runs one action on it. `player/playerStore.ts` (Zustand)
  holds the running session and the highlighted layers. Presenting never edits the document.
- `player/startPresentation.ts` picks the first screen: the selected one, the first start
  flow, or the first frame.
- `player/playerLayout.ts` fits the screen (or the device size) in the window and places
  overlays; `player/playerFrames.ts` builds that from the document.
- `player/playerHitTest.ts` finds the layer under the pointer and the link it (or a
  parent) has; `player/playerEvents.ts` runs clicks, hover and press (undone when they
  end), delays and keys, and shows the hints after a click on nothing.
- `player/usePlayerInput.ts` and `player/usePlayerCanvas.ts` connect the canvas element.
- `render/playerRenderer.ts` draws on its own canvas and WebGL context with the editor's
  `drawContent`; `render/deviceFrame.ts` draws the plain device outline.

## Transitions

- `animation/easing.ts` turns time into progress along an easing curve.
- `animation/transitionMotion.ts` says where the leaving and arriving views are, and how
  faded, at a given progress for each kind of transition.
- `animation/transitionLayers.ts` decides what moves: the whole view when the screen
  changes, only the overlay that opens or closes otherwise.
- `animation/smartAnimate.ts` matches layers by name path and builds, for each frame of
  the animation, the arriving frame with in-between layers (`animation/tween.ts`) and the
  leaving frame's unmatched layers fading out. `render/smartAnimateScenes.ts` keeps the two
  small scenes the renderer draws them from.
- `model/transitionEdits.ts` keeps a link's animation complete when its kind or easing
  changes. The player store keeps the view a change came from until the renderer says the
  animation has ended.

## Scrolling and flows

- `player/scrolling.ts` works out how far a frame can scroll, which frame the pointer
  scrolls, where a "scroll to" link goes, and the copy of the shown frames (only those)
  with scrolled content moved; fixed layers stay. That copy is what the player draws and
  hit tests, so scrolled layers are clicked where they show.
- `player/scrollInput.ts` handles the wheel and drag-scrolling; `player/scrollBars.ts`
  places the scroll bar thumbs.
- `model/flowCommands.ts` adds, renames and removes start flows; `startPresentation.ts`
  switches between them.
