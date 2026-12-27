// The report shown after an import that changed something (fonts replaced, parts left
// out). Kept apart from the dialog so import code needs no interface imports.
import { create } from 'zustand';

export interface ImportReport {
  readonly name: string;
  readonly items: readonly string[];
}

interface ImportReportState {
  report: ImportReport | null;
  show: (report: ImportReport | null) => void;
}

export const useImportReportStore = create<ImportReportState>()((set) => ({
  report: null,
  show: (report) => {
    set({ report });
  },
}));
