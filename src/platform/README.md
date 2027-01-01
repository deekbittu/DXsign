# platform

The platform adapter: the only code in DXH Studio that talks to files, browser storage and
assets directly. Everything else asks `getPlatform()` for a `PlatformAdapter`
(`platformAdapter.ts`) and never calls browser file or storage APIs itself. A desktop
build (Tauri 2) can later supply its own adapter without changing any feature code.

## Parts

- `files`: open, save and save as.
  - Chrome and Edge use the File System Access API (`browser/fileSystemAccess.ts`), so
    Save writes back to the same file. File locations are plain data holding the file
    handle, so they can be stored in IndexedDB for Recent files.
  - Safari and Firefox use the fallback (`browser/fallbackFileAccess.ts`): opening uses a
    file input, and every save downloads a copy. `files.canSaveInPlace` tells the UI which
    one is active so it can explain the difference.
- `assets`: large binary assets in the Origin Private File System
  (`browser/opfsAssetStore.ts`). Asset IDs are checked so they cannot name other folders.
- `storage`: how much space is used and a request that the browser keeps DXH Studio's data.
- `versions`: saved versions of documents in IndexedDB (`browser/versionStore.ts`), listed
  per document, newest first.

## Errors

Every failure is thrown as a `PlatformError` with a plain `kind` (permission-denied,
not-found, storage-full, unsupported, read-failed, write-failed) and the original error as
its `cause`. Closing a file picker is not an error: those calls resolve to `null`.
