// The platform adapter interface: the only way the rest of DXH Studio touches files,
// browser storage and assets. The browser implements it now; a Tauri desktop
// implementation can be added later without changing any feature code.

/** A place a file came from or was saved to. Opaque outside the platform folder. */
export interface FileLocation {
  readonly kind: 'handle' | 'download';
  readonly name: string;
}

export interface OpenedTextFile {
  readonly name: string;
  readonly text: string;
  readonly sizeInBytes: number;
  /** Null when the browser cannot save back to the same file (download fallback). */
  readonly location: FileLocation | null;
}

export interface OpenedBinaryFile {
  readonly name: string;
  /** For example "image/png"; empty when the browser does not know. */
  readonly mimeType: string;
  readonly bytes: Uint8Array;
}

export interface FilePickerOptions {
  /** Shown in the system dialog, for example "DXH Studio design". */
  readonly description: string;
  /** File extensions including the dot, for example [".dxh"]. */
  readonly extensions: readonly string[];
  readonly mimeType: string;
}

export interface SaveTextOptions extends FilePickerOptions {
  readonly suggestedName: string;
}

export interface FileAccess {
  /** Resolves to null when the user cancels the picker. */
  openTextFile(options: FilePickerOptions): Promise<OpenedTextFile | null>;
  /** Asks for a file such as an image and reads its bytes. Null when cancelled. */
  openBinaryFile(options: FilePickerOptions): Promise<OpenedBinaryFile | null>;
  /** Saves over an existing file. */
  saveTextFile(location: FileLocation, text: string): Promise<void>;
  /** Asks where to save. Resolves to null when the user cancels. */
  saveTextFileAs(text: string, options: SaveTextOptions): Promise<FileLocation | null>;
  /** Saves exported bytes (an image, SVG or PDF) where the person picks; null if cancelled. */
  saveBinaryFileAs(data: Blob, options: SaveTextOptions): Promise<FileLocation | null>;
  /** Reads a file again from a remembered location, such as a recent file. */
  reopenTextFile(location: FileLocation): Promise<OpenedTextFile>;
  /** True when files can be saved in place; false means every save is a download. */
  readonly canSaveInPlace: boolean;
}

export interface AssetStore {
  writeAsset(assetId: string, data: Blob): Promise<void>;
  /** Resolves to null when there is no asset with this ID. */
  readAsset(assetId: string): Promise<Blob | null>;
  deleteAsset(assetId: string): Promise<void>;
  listAssetIds(): Promise<string[]>;
}

export interface StorageUsage {
  readonly usedBytes: number;
  readonly availableBytes: number;
}

export interface StorageInfo {
  /** Resolves to null when the browser cannot report usage. */
  getUsage(): Promise<StorageUsage | null>;
  /** Asks the browser not to clear DXH Studio's data when space runs low. */
  requestPersistence(): Promise<boolean>;
}

export interface ErrorLogEntry {
  readonly time: string;
  readonly code: string;
  readonly message: string;
  /** Technical details, shown only under "Show details". */
  readonly details: string;
}

export interface ErrorLogStore {
  add(entry: ErrorLogEntry): Promise<void>;
  /** Newest first. */
  listRecent(limit: number): Promise<ErrorLogEntry[]>;
  clear(): Promise<void>;
}

export interface RecentFile {
  readonly id: number;
  readonly name: string;
  /** ISO time the file was last opened or saved. */
  readonly openedAt: string;
  readonly location: FileLocation;
}

export interface RecentFilesStore {
  /** Most recent first. */
  list(): Promise<RecentFile[]>;
  remember(location: FileLocation, openedAt: string): Promise<void>;
  remove(id: number): Promise<void>;
  clear(): Promise<void>;
}

/** Small user preferences, such as the color theme. Values must be plain JSON data. */
export interface SettingsStore {
  /** Resolves to undefined when the setting was never saved. */
  read(key: string): Promise<unknown>;
  write(key: string, value: unknown): Promise<void>;
}

/** Unsaved work kept in browser storage so it survives a crash or a closed tab. */
export interface RecoverySnapshot {
  readonly documentId: string;
  readonly documentName: string;
  /** The document as .dxh text. */
  readonly text: string;
  /** ISO time of the autosave. */
  readonly savedAt: string;
  /** Where the document was last saved, if it was. */
  readonly location: FileLocation | null;
}

export interface RecoveryStore {
  save(snapshot: RecoverySnapshot): Promise<void>;
  /** The most recent snapshot, or null when there is nothing to recover. */
  latest(): Promise<RecoverySnapshot | null>;
  remove(documentId: string): Promise<void>;
  clear(): Promise<void>;
}

/** A named copy of a document, kept on this computer to compare with later. */
export interface SavedVersion {
  readonly id: string;
  /** The document the version belongs to. */
  readonly documentId: string;
  readonly name: string;
  /** ISO time the version was saved. */
  readonly savedAt: string;
  /** The document as .dxh text. */
  readonly text: string;
}

export interface VersionStore {
  /** The document's versions, newest first. */
  list(documentId: string): Promise<SavedVersion[]>;
  /** Adds a version, or replaces the one with the same ID. */
  save(version: SavedVersion): Promise<void>;
  remove(id: string): Promise<void>;
}

export interface ClipboardAccess {
  writeText(text: string): Promise<void>;
  /** The clipboard's text. Browsers may ask the user first, or refuse. */
  readText(): Promise<string>;
  /** A PNG, JPG or WebP image on the clipboard, or null when there is none. */
  readImage(): Promise<Blob | null>;
}

/** A font installed on the computer, as the Local Font Access API reports it. */
export interface LocalFont {
  readonly family: string;
  /** Style name such as "Bold Italic". */
  readonly style: string;
  readonly postscriptName: string;
  blob(): Promise<Blob>;
}

export interface FontAccess {
  /** Font files the user added, kept between visits. */
  readonly saved: AssetStore;
  /** Lists the computer's fonts (asks permission first); null where browsers can't. */
  readonly queryLocalFonts: (() => Promise<readonly LocalFont[]>) | null;
}

export interface PlatformAdapter {
  readonly name: 'browser';
  readonly files: FileAccess;
  readonly assets: AssetStore;
  readonly storage: StorageInfo;
  readonly errorLog: ErrorLogStore;
  readonly recentFiles: RecentFilesStore;
  readonly recovery: RecoveryStore;
  readonly versions: VersionStore;
  readonly settings: SettingsStore;
  readonly clipboard: ClipboardAccess;
  readonly fonts: FontAccess;
}
