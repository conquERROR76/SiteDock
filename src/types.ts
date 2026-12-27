export type BrowserEngine = "chromium" | "firefox" | "other";

export interface BrowserInfo {
  id: string;
  name: string;
  executable: string;
  engine: BrowserEngine;
  supportsAppMode: boolean;
  supportsIsolatedProfile: boolean;
  isCustom?: boolean;
}

export interface CustomBrowser {
  id: string;
  name: string;
  executable: string;
  engine: BrowserEngine;
}

export interface BrowserProfile {
  id: string;
  name: string;
  directory: string;
}

export interface IconCandidatePreview {
  dataUrl: string;
  sourceUrl: string;
  width: number;
  height: number;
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
  // v0.2.0
  category: string;
  favorite: boolean;
  sortOrder: number;
  browserProfile: string | null;
  extraArgs: string | null;
  incognito: boolean;
  startMaximized: boolean;
  firefoxMinimalUi: boolean;
  iconBgColor: string | null;
  iconRounded: boolean;
}

export interface FetchedSiteMeta {
  normalizedUrl: string;
  suggestedName: string;
  iconDataUrl: string | null;
  iconSourceUrl: string | null;
  iconWidth: number | null;
  iconHeight: number | null;
  iconCandidates: IconCandidatePreview[];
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
  // v0.2.0
  category: string;
  favorite: boolean;
  browserProfile?: string | null;
  extraArgs?: string | null;
  incognito: boolean;
  startMaximized: boolean;
  firefoxMinimalUi: boolean;
  iconBgColor?: string | null;
  iconRounded: boolean;
}

export interface PlatformInfo {
  os: string;
  isMobile: boolean;
  supportsDesktopShortcuts: boolean;
  supportsStartMenuShortcuts: boolean;
  supportsIsolatedProfiles: boolean;
  supportsHomeScreenPin: boolean;
}

export interface ProfileStats {
  exists: boolean;
  sizeBytes: number;
}

export interface ImportResult {
  importedApps: number;
  updatedApps: number;
  importedBrowsers: number;
}

export interface LanSyncInfo {
  url: string;
  qrSvg: string;
  expiresInSecs: number;
}

export interface UpdateInfo {
  currentVersion: string;
  latestVersion: string;
  hasUpdate: boolean;
  releaseUrl: string;
  releaseNotes: string | null;
}
