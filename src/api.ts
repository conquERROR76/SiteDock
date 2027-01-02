import { invoke } from "@tauri-apps/api/core";
import type {
  BrowserEngine,
  BrowserInfo,
  BrowserProfile,
  CustomBrowser,
  FetchedSiteMeta,
  ImportResult,
  LanSyncInfo,
  PlatformInfo,
  ProfileStats,
  SaveWebAppRequest,
  UpdateInfo,
  WebApp,
} from "./types";

export async function getAppVersion(): Promise<string> {
  return invoke<string>("get_app_version");
}

export async function getPlatformInfo(): Promise<PlatformInfo> {
  return invoke<PlatformInfo>("get_platform_info");
}

export async function listBrowsers(): Promise<BrowserInfo[]> {
  return invoke<BrowserInfo[]>("list_browsers");
}

export async function listCustomBrowsers(): Promise<CustomBrowser[]> {
  return invoke<CustomBrowser[]>("list_custom_browsers");
}

export async function addCustomBrowser(
  name: string,
  executable: string,
  engine: BrowserEngine
): Promise<CustomBrowser> {
  return invoke<CustomBrowser>("add_custom_browser", { name, executable, engine });
}

export async function removeCustomBrowser(id: string): Promise<boolean> {
  return invoke<boolean>("remove_custom_browser", { id });
}

export async function pickBrowserExe(): Promise<string | null> {
  return invoke<string | null>("pick_browser_exe");
}

export async function listBrowserProfiles(
  executable: string,
  engine: BrowserEngine
): Promise<BrowserProfile[]> {
  return invoke<BrowserProfile[]>("list_browser_profiles", { executable, engine });
}

export async function listApps(): Promise<WebApp[]> {
  return invoke<WebApp[]>("list_apps");
}

export async function fetchSiteMeta(url: string): Promise<FetchedSiteMeta> {
  return invoke<FetchedSiteMeta>("fetch_site_meta", { url });
}

export async function saveApp(request: SaveWebAppRequest): Promise<WebApp> {
  return invoke<WebApp>("save_app", { request });
}

export async function toggleFavorite(id: string): Promise<WebApp> {
  return invoke<WebApp>("toggle_favorite", { id });
}

export async function reorderApps(orderedIds: string[]): Promise<WebApp[]> {
  return invoke<WebApp[]>("reorder_apps", { orderedIds });
}

export async function deleteApp(id: string, deleteProfile = false): Promise<boolean> {
  return invoke<boolean>("delete_app", { id, deleteProfile });
}

export async function getProfileStats(id: string): Promise<ProfileStats> {
  return invoke<ProfileStats>("get_profile_stats", { id });
}

export async function clearProfile(id: string): Promise<boolean> {
  return invoke<boolean>("clear_profile", { id });
}

export async function launchApp(id: string): Promise<void> {
  return invoke<void>("launch_app", { id });
}

export async function launchWorkspace(category: string): Promise<number> {
  return invoke<number>("launch_workspace", { category });
}

export async function exportData(): Promise<string> {
  return invoke<string>("export_data");
}

export async function importData(json: string): Promise<ImportResult> {
  return invoke<ImportResult>("import_data", { json });
}

export async function importFromUrl(url: string): Promise<ImportResult> {
  return invoke<ImportResult>("import_from_url", { url });
}

export async function startLanSync(): Promise<LanSyncInfo> {
  return invoke<LanSyncInfo>("start_lan_sync");
}

export async function checkForUpdates(): Promise<UpdateInfo> {
  return invoke<UpdateInfo>("check_for_updates");
}

export async function getPendingSharedUrl(): Promise<string | null> {
  return invoke<string | null>("get_pending_shared_url");
}

export async function pinAndroidShortcut(id: string): Promise<boolean> {
  return invoke<boolean>("pin_android_shortcut", { id });
}

export async function openExternalUrl(url: string): Promise<void> {
  return invoke<void>("open_external_url", { url });
}

export async function saveExportFile(fileName: string, content: string): Promise<boolean> {
  return invoke<boolean>("save_export_file", { fileName, content });
}

export async function isPlayStoreBuild(): Promise<boolean> {
  return invoke<boolean>("is_play_store_build");
}
