// Checks that picker option lists in the messages hold only text, so a section pasted into
// the wrong list can't reach a picker and crash it.
import { messages } from './messages';

const OPTION_LISTS = {
  fillTypes: messages.properties.fillTypes,
  scaleModes: messages.properties.scaleModes,
  strokeAligns: messages.properties.strokeAligns,
  effectTypes: messages.properties.effectTypes,
  codeLanguages: messages.inspect.code.languages,
  units: messages.inspect.code.unitNames,
  colorFormats: messages.inspect.colorFormats,
  exportFormats: messages.exchange.formats,
  exportScales: messages.exchange.scales,
  dataRoles: messages.inspect.data.roles,
  dataSamples: messages.inspect.data.samples,
  frameChoices: messages.reactExport.frameChoices,
};

describe('messages', () => {
  it.each(Object.entries(OPTION_LISTS))('%s holds only text', (_name, options) => {
    for (const label of Object.values(options)) expect(typeof label).toBe('string');
  });
});
