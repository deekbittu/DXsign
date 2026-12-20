// Gives the rest of DXH Studio the platform adapter for the environment it runs in.
import type { PlatformAdapter } from './platformAdapter';
import { createBrowserPlatform } from './browser/createBrowserPlatform';

let currentPlatform: PlatformAdapter | null = null;

export function getPlatform(): PlatformAdapter {
  currentPlatform ??= createBrowserPlatform();
  return currentPlatform;
}

/** Replaces the platform, for tests and for a future desktop build. */
export function setPlatform(platform: PlatformAdapter): void {
  currentPlatform = platform;
}
