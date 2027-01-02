use serde::{Deserialize, Serialize};
use sitedock_core::models::{BrowserEngine, BrowserInfo, WebApp};
use tauri::plugin::{Builder as PluginBuilder, PluginHandle, TauriPlugin};
use tauri::{AppHandle, Manager, Runtime};

const PLUGIN_IDENTIFIER: &str = "com.sitedock.app";

struct AndroidPluginState<R: Runtime>(PluginHandle<R>);

#[derive(Debug, Deserialize)]
#[serde(rename_all = "camelCase")]
struct AndroidBrowsersResponse {
    browsers: Vec<AndroidBrowserItem>,
}

#[derive(Debug, Deserialize)]
#[serde(rename_all = "camelCase")]
struct AndroidBrowserItem {
    package_name: String,
    name: String,
}

#[derive(Debug, Serialize)]
#[serde(rename_all = "camelCase")]
struct LaunchPayload<'a> {
    url: &'a str,
    package_name: &'a str,
}

#[derive(Debug, Serialize)]
#[serde(rename_all = "camelCase")]
struct PinShortcutPayload<'a> {
    id: &'a str,
    name: &'a str,
    url: &'a str,
    package_name: &'a str,
    icon_base64: Option<&'a str>,
}

#[derive(Debug, Deserialize)]
#[serde(rename_all = "camelCase")]
struct SharedUrlResponse {
    url: Option<String>,
}

#[derive(Debug, Deserialize)]
#[serde(rename_all = "camelCase")]
struct PinResponse {
    pinned: bool,
}

#[derive(Debug, Deserialize)]
#[serde(rename_all = "camelCase")]
struct DistributionResponse {
    play_store: bool,
}

#[derive(Debug, Serialize)]
#[serde(rename_all = "camelCase")]
struct SaveTextFilePayload<'a> {
    file_name: &'a str,
    content: &'a str,
}

#[derive(Debug, Deserialize)]
struct SaveTextFileResponse {
    saved: bool,
}

pub fn init_plugin<R: Runtime>() -> TauriPlugin<R> {
    PluginBuilder::new("sitedock-android")
        .setup(|app, api| {
            let handle = api.register_android_plugin(PLUGIN_IDENTIFIER, "SiteDockPlugin")?;
            app.manage(AndroidPluginState(handle));
            Ok(())
        })
        .build()
}

pub fn list_android_browsers<R: Runtime>(app: &AppHandle<R>) -> Result<Vec<BrowserInfo>, String> {
    let state = app.state::<AndroidPluginState<R>>();
    let resp: AndroidBrowsersResponse = state
        .0
        .run_mobile_plugin("listBrowsers", ())
        .map_err(|e| format!("Android tarayıcıları alınamadı: {e}"))?;

    Ok(resp
        .browsers
        .into_iter()
        .map(|b| {
            let lower = b.package_name.to_ascii_lowercase();
            let engine = if lower.contains("firefox") || lower.contains("fenix") || lower.contains("mull") {
                BrowserEngine::Firefox
            } else if lower.contains("chrome")
                || lower.contains("brave")
                || lower.contains("edge")
                || lower.contains("vivaldi")
                || lower.contains("opera")
                || lower.contains("kiwi")
                || lower.contains("cromite")
                || lower.contains("samsung")
            {
                BrowserEngine::Chromium
            } else {
                BrowserEngine::Other
            };
            BrowserInfo {
                id: b.package_name.clone(),
                name: b.name,
                executable: b.package_name,
                engine,
                supports_app_mode: false,
                supports_isolated_profile: false,
                is_custom: false,
            }
        })
        .collect())
}

pub fn launch_in_android_browser<R: Runtime>(
    app: &AppHandle<R>,
    url: &str,
    package_name: &str,
) -> Result<(), String> {
    let state = app.state::<AndroidPluginState<R>>();
    state
        .0
        .run_mobile_plugin::<serde_json::Value>(
            "launchUrl",
            LaunchPayload { url, package_name },
        )
        .map(|_| ())
        .map_err(|e| format!("Android tarayıcısı açılamadı: {e}"))
}

pub fn pin_shortcut<R: Runtime>(app: &AppHandle<R>, web_app: &WebApp) -> Result<bool, String> {
    let state = app.state::<AndroidPluginState<R>>();
    let icon_base64 = web_app.icon_data_url.as_deref().map(|d| {
        d.split_once(',').map(|(_, b64)| b64).unwrap_or(d)
    });
    let resp: PinResponse = state
        .0
        .run_mobile_plugin(
            "pinShortcut",
            PinShortcutPayload {
                id: &web_app.id,
                name: &web_app.name,
                url: &web_app.url,
                package_name: &web_app.browser_executable,
                icon_base64,
            },
        )
        .map_err(|e| format!("Ana ekrana sabitlenemedi: {e}"))?;
    Ok(resp.pinned)
}

pub fn is_play_store<R: Runtime>(app: &AppHandle<R>) -> Result<bool, String> {
    let state = app.state::<AndroidPluginState<R>>();
    let resp: DistributionResponse = state
        .0
        .run_mobile_plugin("getDistribution", ())
        .map_err(|e| e.to_string())?;
    Ok(resp.play_store)
}

pub async fn save_text_file<R: Runtime>(
    app: &AppHandle<R>,
    file_name: &str,
    content: &str,
) -> Result<bool, String> {
    let handle = app.state::<AndroidPluginState<R>>().0.clone();
    let resp: SaveTextFileResponse = handle
        .run_mobile_plugin_async("saveTextFile", SaveTextFilePayload { file_name, content })
        .await
        .map_err(|e| e.to_string())?;
    Ok(resp.saved)
}

pub fn take_shared_url<R: Runtime>(app: &AppHandle<R>) -> Result<Option<String>, String> {
    let state = app.state::<AndroidPluginState<R>>();
    let resp: SharedUrlResponse = state
        .0
        .run_mobile_plugin("takeSharedUrl", ())
        .map_err(|e| format!("Paylaşılan URL alınamadı: {e}"))?;
    Ok(resp.url)
}
