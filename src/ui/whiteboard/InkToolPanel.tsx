// The marker and highlighter panel: while either tool is on with nothing selected, the
// color of the next line. Marker and highlighter each keep their own color.
import { ColorSwatch, ColorSwatchPicker } from '@adobe/react-spectrum';
import { useBoardStore } from '../../whiteboard/editing/boardStore';
import { HIGHLIGHT_COLORS, INK_COLORS } from '../../whiteboard/model/boardTypes';
import { messages } from '../messages';
import { Note, PropertySection } from '../properties/fields';

const text = messages.whiteboard;

export function InkToolPanel({ brush }: { readonly brush: 'marker' | 'highlighter' }) {
  const isMarker = brush === 'marker';
  const color = useBoardStore((state) => (isMarker ? state.markerColor : state.highlighterColor));
  const colors = isMarker ? INK_COLORS : HIGHLIGHT_COLORS;
  return (
    <PropertySection title={isMarker ? text.markerName : text.highlighterName}>
      <ColorSwatchPicker
        aria-label={text.inkSection}
        value={color}
        size="S"
        density="compact"
        rounding="default"
        onChange={(picked) => {
          const hex = picked.toString('hex').toLowerCase();
          const board = useBoardStore.getState();
          if (isMarker) board.setMarkerColor(hex);
          else board.setHighlighterColor(hex);
        }}
      >
        {colors.map((each) => (
          <ColorSwatch key={each} color={each} />
        ))}
      </ColorSwatchPicker>
      <Note>{text.inkHint}</Note>
    </PropertySection>
  );
}
