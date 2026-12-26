export type BrowserEngine = "chromium" | "firefox" | "other";

export interface BrowserInfo {
  id: string;
  name: string;
  executable: string;
  engine: BrowserEngine;
  supportsAppMode: boolean;
  supportsIsolatedProfile: boolean;
}

export interface WebApp {
  id: string;
  name: string;
  url: string;
  browserId: string;
  browserName: string;
  browserExecutable: string;
  browserEngine: BrowserEngine;
  isolatedProfile: boolean;
  createDesktopShortcut: boolean;
  createStartMenuShortcut: boolean;
  iconPngPath: string | null;
  iconIcoPath: string | null;
  iconDataUrl: string | null;
  desktopShortcutPath: string | null;
  startMenuShortcutPath: string | null;
  profileDir: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface FetchedSiteMeta {
  normalizedUrl: string;
  suggestedName: string;
  iconDataUrl: string | null;
  iconSourceUrl: string | null;
  iconWidth: number | null;
  iconHeight: number | null;
}

export interface SaveWebAppRequest {
  id?: string | null;
  name: string;
  url: string;
  browserId: string;
  browserName: string;
  browserExecutable: string;
  browserEngine: BrowserEngine;
  isolatedProfile: boolean;
  createDesktopShortcut: boolean;
  createStartMenuShortcut: boolean;
  iconDataUrl?: string | null;
}

export interface PlatformInfo {
  os: string;
  isMobile: boolean;
  supportsDesktopShortcuts: boolean;
  supportsStartMenuShortcuts: boolean;
  supportsIsolatedProfiles: boolean;
  supportsHomeScreenPin: boolean;
}
