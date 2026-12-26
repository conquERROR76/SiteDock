import { invoke } from "@tauri-apps/api/core";
import type {
  BrowserInfo,
  FetchedSiteMeta,
  PlatformInfo,
  SaveWebAppRequest,
  WebApp,
} from "./types";

export async function getPlatformInfo(): Promise<PlatformInfo> {
  return invoke<PlatformInfo>("get_platform_info");
}

export async function listBrowsers(): Promise<BrowserInfo[]> {
  return invoke<BrowserInfo[]>("list_browsers");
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

export async function deleteApp(id: string): Promise<boolean> {
  return invoke<boolean>("delete_app", { id });
}

export async function launchApp(id: string): Promise<void> {
  return invoke<void>("launch_app", { id });
}

export async function pinAndroidShortcut(id: string): Promise<boolean> {
  return invoke<boolean>("pin_android_shortcut", { id });
}

export async function openExternalUrl(url: string): Promise<void> {
  return invoke<void>("open_external_url", { url });
}
