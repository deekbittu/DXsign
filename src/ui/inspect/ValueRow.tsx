// One value in the Inspect panel: its name on the left and the value, in the code font, on
// the right, with the style or variable name above the value when there is one. The whole
// row is a button that copies the value.
import type { InspectRow } from '../../inspect/values/valueTypes';
import { messages } from '../messages';
import { copyValue } from './copyValue';
import './inspectPanel.css';

export function ValueRow({ row }: { readonly row: InspectRow }) {
  return (
    <button
      type="button"
      className="dxh-inspect-row"
      aria-label={messages.inspect.copyValue(row.label, row.token ?? row.value)}
      onClick={() => {
        void copyValue(row.label, row.value);
      }}
    >
      <span className="dxh-inspect-label">{row.label}</span>
      <span className="dxh-inspect-value-group">
        {row.token ? <span className="dxh-inspect-token">{row.token}</span> : null}
        <span className="dxh-inspect-value" data-testid="inspect-value">
          {row.swatch ? (
            <span
              className="dxh-inspect-swatch"
              style={{ background: row.swatch.color, opacity: row.swatch.opacity }}
              aria-hidden="true"
            />
          ) : null}
          {row.value}
        </span>
      </span>
    </button>
  );
}
