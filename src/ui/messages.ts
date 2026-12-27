// Every piece of user-facing text in DXH Studio, grouped by feature.
// Components read text from here so wording stays consistent and testable.
// Error messages follow one pattern: what happened, how to fix it, and whether work is safe.

export interface ProblemText {
  /** Short code shown in small text, searchable in the error log and HELP.md. */
  readonly code: string;
  /** What happened, in plain words. */
  readonly what: string;
  /** How to fix it, as clear steps. */
  readonly fix: string;
  /** Whether the user's work is safe. */
  readonly workSafety: string;
}

export const messages = {
  app: {
    name: 'DXH Studio',
    logoLabel: 'DXH Studio logo',
  },
  theme: {
    switchToLight: 'Switch to light theme',
    switchToDark: 'Switch to dark theme',
  },
  shell: {
    layersTitle: 'Layers',
    propertiesTitle: 'Properties',
    canvasLabel: 'Design canvas',
    documentNameLabel: 'Document name',
    documentNameRequired: 'Enter a name for this document.',
  },
  emptyStates: {
    layers: {
      title: 'This page has no layers yet.',
      hint: 'Press F to draw a frame or R for a rectangle.',
    },
    properties: {
      title: 'Nothing is selected.',
      hint: 'Select a layer to see and change its properties.',
    },
  },
  status: {
    offline: 'You’re offline. Everything still works and saves on this device.',
    online: 'Online',
    zoom: (percent: number) => `Zoom ${String(percent)}%`,
    allSaved: 'All changes saved',
    autosavedAt: (time: string) => `Autosaved at ${time}`,
    unsaved: 'Unsaved changes',
  },
  files: {
    menuLabel: 'File',
    newDesign: 'New design',
    open: 'Open…',
    save: 'Save',
    saveAs: 'Save as…',
    closeDesign: 'Close design',
    pickerDescription: 'DXH Studio design',
    saved: (fileName: string) => `Saved ${fileName}.`,
    downloaded: (fileName: string) =>
      `Downloaded ${fileName}. This browser saves a new copy each time; open it from your Downloads folder.`,
    upgraded: (fromVersion: number) =>
      `This file was made with an older DXH Studio (format version ${String(fromVersion)}). It was upgraded; save it to keep the upgrade.`,
    retrySave: 'Retry save',
    saveAsFile: 'Save as file',
    chooseAnotherFile: 'Choose another file',
    keepCurrentWork: 'Keep current work',
    unsavedDialog: {
      title: 'Save your changes first?',
      body: (documentName: string) =>
        `“${documentName}” has changes that aren’t saved to a file yet.`,
      save: 'Save and continue',
      discard: 'Continue without saving',
      cancel: 'Keep editing',
    },
  },
  settings: {
    open: 'Open settings',
    title: 'Settings',
    close: 'Close settings',
    tabs: { appearance: 'Appearance', storage: 'Storage', errorLog: 'Error log' },
    themeLabel: 'Theme',
    themeDark: 'Dark',
    themeLight: 'Light',
    storageUsed: (used: string, available: string) =>
      `DXH Studio uses ${used}. ${available} is still available.`,
    storageUnknown: 'This browser doesn’t report how much storage DXH Studio uses.',
    removeAutosaves: 'Remove autosaved copies',
    removeAutosavesHelp:
      'Deletes autosaved copies of unsaved work. Files you saved yourself are not affected.',
    removeAutosavesConfirm: {
      title: 'Remove autosaved copies?',
      body: 'Unsaved work in these copies can’t be restored afterwards. Files you saved yourself are not affected.',
      confirm: 'Remove copies',
      cancel: 'Keep copies',
    },
    autosavesRemoved: 'Autosaved copies removed.',
    clearRecentFiles: 'Clear recent files list',
    recentFilesCleared: 'Recent files list cleared. The files themselves are not changed.',
    errorLogEmpty: 'No problems have been recorded.',
    errorLogEmptyHint:
      'Problems DXH Studio runs into are listed here with their codes and details.',
    errorLogColumns: { time: 'Time', code: 'Code', message: 'What happened', actions: 'Details' },
    copyDetails: 'Copy details',
    detailsCopied: 'Details copied. Paste them into Claude or a note to get help.',
    clearErrorLog: 'Clear error log',
    errorLogCleared: 'Error log cleared.',
    errorLogLabel: 'Recent problems',
  },
  offline: {
    ready: 'DXH Studio is ready to work offline.',
    updateReady: 'A new version of DXH Studio is ready. Your work is autosaved before it reloads.',
  },
  recovery: {
    title: 'Restore your unsaved work?',
    body: (timeAgo: string) =>
      `DXH Studio closed unexpectedly. Your work from ${timeAgo} was saved.`,
    namedBody: (documentName: string) => `Unsaved work: “${documentName}”.`,
    restore: 'Restore my work',
    startFresh: 'Start fresh',
    startFreshNote: 'Start fresh removes the saved copy. This can’t be undone.',
    restored: 'Your work was restored. Save it to a file to keep it.',
  },
  recentFiles: {
    title: 'Recent files',
    empty: 'You have no recent files.',
    createNew: 'Create new design',
    openFile: 'Open .dxh file',
    remove: (fileName: string) => `Remove ${fileName} from recent files`,
    openedAt: (when: string) => `Opened ${when}`,
    listLabel: 'Recent files',
  },
  document: {
    untitledName: 'Untitled design',
    firstPageName: 'Page 1',
  },
  commands: {
    renameDocument: 'Rename document',
    addLayer: (name: string) => `Add ${name}`,
    moveLayers: 'Move layers',
    resizeLayers: 'Resize layers',
    rotateLayers: 'Rotate layers',
    deleteLayers: 'Delete layers',
    changeLayers: 'Change layers',
  },
  layers: {
    defaultNames: {
      frame: 'Frame',
      rectangle: 'Rectangle',
      ellipse: 'Ellipse',
      polygon: 'Polygon',
      star: 'Star',
      line: 'Line',
      arrow: 'Arrow',
    },
  },
  tools: {
    groupLabel: 'Tools',
    move: 'Move (V)',
    hand: 'Hand (H)',
    frame: 'Frame (F)',
    rectangle: 'Rectangle (R)',
  },
  zoom: {
    menuLabel: 'Zoom and view',
    zoomIn: 'Zoom in',
    zoomOut: 'Zoom out',
    zoomTo100: 'Zoom to 100%',
    zoomToFit: 'Zoom to fit',
    zoomToSelection: 'Zoom to selection',
    showRulers: 'Rulers',
    showPixelGrid: 'Pixel grid',
    showLayoutGrids: 'Layout grids',
    snapToPixels: 'Snap to pixels',
  },
  rulers: {
    horizontal: 'Horizontal ruler',
    vertical: 'Vertical ruler',
  },
  problems: {
    showDetails: 'Show details',
    codeLabel: 'Code',
    reloadApp: 'Reload DXH Studio',
    closeMessage: 'Close message',
  },
  errors: {
    unexpected: {
      code: 'DXH-APP-001',
      what: 'DXH Studio ran into a problem it didn’t expect.',
      fix: 'You can keep working. If something looks wrong, save a copy with Save as, then reload DXH Studio.',
      workSafety: 'Your open work has not been changed.',
    },
    viewCrashed: {
      code: 'DXH-APP-002',
      what: 'This part of DXH Studio stopped working.',
      fix: 'Reload DXH Studio to continue.',
      workSafety: 'Your last autosave is kept and will be offered when DXH Studio starts again.',
    },
    fileUnreadable: {
      code: 'DXH-FILE-001',
      what: 'This file couldn’t be read.',
      fix: 'Check that the file still exists and that DXH Studio may open it, then choose it again.',
      workSafety: 'Your current work is still open.',
    },
    fileSyntax: {
      code: 'DXH-FILE-002',
      what: 'This file couldn’t be opened.',
      fix: 'Open the file in a text editor or AI tool, fix the line shown, then try again.',
      workSafety: 'Your current work is still open, and the file was not changed.',
    },
    fileInvalid: {
      code: 'DXH-FILE-003',
      what: 'This file couldn’t be opened because part of it doesn’t follow the .dxh format.',
      fix: 'Open the file in a text editor or AI tool, fix the line shown (FORMAT.md explains every field), then try again.',
      workSafety: 'Your current work is still open, and the file was not changed.',
    },
    fileNewer: {
      code: 'DXH-FILE-004',
      what: 'This file was made with a newer version of DXH Studio.',
      fix: 'Reload DXH Studio while online to update it, then open the file again.',
      workSafety: 'Your current work is still open, and the file was not changed.',
    },
    fileNotDxh: {
      code: 'DXH-FILE-005',
      what: 'This isn’t a DXH Studio file.',
      fix: 'Choose a file that ends in .dxh.',
      workSafety: 'Your current work is still open.',
    },
    fileSaveFailed: {
      code: 'DXH-FILE-006',
      what: 'This file couldn’t be saved.',
      fix: 'Press Retry save. If it fails again, use Save as to choose another place.',
      workSafety: 'Your work is still open in DXH Studio and kept in autosave.',
    },
    filePermission: {
      code: 'DXH-FILE-007',
      what: 'DXH Studio wasn’t allowed to use this file.',
      fix: 'Try again and choose Allow when the browser asks, or use Save as to pick another place.',
      workSafety: 'Your work is still open in DXH Studio and kept in autosave.',
    },
    recentFileMissing: {
      code: 'DXH-FILE-008',
      what: 'This recent file can’t be found. It may have been moved, renamed or deleted.',
      fix: 'Choose the file again with Open .dxh file. It will be added back to Recent files.',
      workSafety: 'Your work is not affected.',
    },
    storageFull: {
      code: 'DXH-STORE-001',
      what: 'Autosave stopped because browser storage is full.',
      fix: 'Save your work as a file now, then remove old files in Settings → Storage.',
      workSafety: 'Your current work is still open.',
    },
    autosaveFailed: {
      code: 'DXH-STORE-002',
      what: 'Autosave couldn’t save a copy of your work.',
      fix: 'Save your work as a file now. Autosave keeps trying every 30 seconds.',
      workSafety: 'Your current work is still open.',
    },
    recoveryUnreadable: {
      code: 'DXH-STORE-003',
      what: 'Autosaved work was found but couldn’t be restored.',
      fix: 'Start a new design or open a file. Copy the details from Settings → Error log if you need the saved text.',
      workSafety: 'Files you saved yourself are not affected.',
    },
    offlineUnavailable: {
      code: 'DXH-APP-004',
      what: 'Offline support couldn’t be turned on, so DXH Studio needs a connection to start next time.',
      fix: 'Reload DXH Studio while online. If this keeps happening, allow site data for DXH Studio in your browser’s settings.',
      workSafety: 'Your work is not affected.',
    },
    copyFailed: {
      code: 'DXH-APP-003',
      what: 'The details couldn’t be copied to the clipboard.',
      fix: 'Allow clipboard access for DXH Studio in your browser’s site settings, then press Copy details again.',
      workSafety: 'Your work is not affected.',
    },
    settingsNotSaved: {
      code: 'DXH-STORE-004',
      what: 'Your settings couldn’t be saved, so they’ll reset when DXH Studio restarts.',
      fix: 'Free up space in Settings → Storage, then change the setting again.',
      workSafety: 'Your work is not affected.',
    },
    canvasUnavailable: {
      code: 'DXH-RENDER-001',
      what: 'The canvas couldn’t start, so your design can’t be shown right now.',
      fix: 'Reload DXH Studio. If this keeps happening, turn on hardware acceleration in your browser’s settings, then reload again.',
      workSafety: 'Your work is safe. Nothing in your document was changed.',
    },
    errorLogUnavailable: {
      code: 'DXH-LOG-001',
      what: 'Problems can’t be saved to the error log right now, so the log only shows problems from this session.',
      fix: 'Free up space in Settings → Storage, then reload DXH Studio.',
      workSafety: 'Your work is not affected.',
    },
  },
  fileProblems: {
    syntaxAtLine: (line: number, reason: string) => `Line ${String(line)} ${reason}.`,
    invalidAtLine: (line: number, field: string, problem: string) =>
      field
        ? `Line ${String(line)}: ${field} ${problem}.`
        : `Line ${String(line)}: the file ${problem}.`,
    newerVersion: (version: number) => `It uses format version ${String(version)}.`,
    syntaxReasons: {
      CommaExpected: 'is missing a comma at the end',
      ColonExpected: 'is missing a colon (:) after a property name',
      CloseBraceExpected: 'is missing a closing brace }',
      CloseBracketExpected: 'is missing a closing bracket ]',
      PropertyNameExpected:
        'has something where a property name in quotes should be (often a comma before })',
      ValueExpected: 'has a property without a value (often a comma before ] or })',
      InvalidSymbol: 'has text that isn’t valid JSON (property names and text need double quotes)',
      InvalidNumberFormat: 'has a number written in a way JSON doesn’t allow',
      EndOfFileExpected: 'has extra text after the end of the document',
      InvalidCommentToken: 'has a comment, which .dxh files don’t allow',
      UnexpectedEndOfComment: 'has a comment, which .dxh files don’t allow',
      UnexpectedEndOfString: 'has text in quotes that is never closed',
      UnexpectedEndOfNumber: 'has an unfinished number',
      InvalidUnicode: 'has an invalid \\u character code',
      InvalidEscapeCharacter: 'has an invalid backslash escape',
      InvalidCharacter: 'has a character that isn’t allowed inside text (such as a line break)',
      unknown: 'has a problem that stops it being read as JSON',
    },
    invalidReasons: {
      'missing-field': (detail: string) => `is missing the required property "${detail}"`,
      'unknown-field': () => 'is not a known property (check the spelling)',
      'wrong-type': (detail: string) =>
        `should be ${detail === 'string' ? 'text in quotes' : `a ${detail}`}`,
      'wrong-value': (detail: string) => `should be one of: ${detail}`,
      'wrong-form': () => 'is not written in the expected form',
      'too-few-items': (detail: string) => `needs at least ${detail} item`,
      'duplicate-items': () => 'lists the same item twice',
      'asset-source': () => 'needs either "data" or "path", but not both',
      'missing-layer': (detail: string) => `lists layer "${detail}", which isn’t in "nodes"`,
      'missing-parent': (detail: string) => `points to "${detail}", which isn’t a page or frame`,
      'wrong-parent': (detail: string) =>
        `lists layer "${detail}", but that layer’s parentId names a different page or frame`,
      'id-mismatch': (detail: string) => `should match its key "${detail}"`,
    },
  },
} as const satisfies { errors: Record<string, ProblemText> } & Record<string, unknown>;

export type ProblemKey = keyof typeof messages.errors;
