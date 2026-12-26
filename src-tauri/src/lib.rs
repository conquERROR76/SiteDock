#[cfg(target_os = "android")]
mod android_bridge;

use std::sync::Arc;

use sitedock_core::models::{
    BrowserInfo, FetchedSiteMeta, PlatformInfo, SaveWebAppRequest, WebApp,
};
use sitedock_core::storage::AppStore;
use sitedock_core::SiteDockService;
use tauri::{AppHandle, Manager, State};

struct AppState {
    service: Arc<SiteDockService>,
}

#[tauri::command]
fn get_platform_info(state: State<'_, AppState>) -> PlatformInfo {
    state.service.platform_info()
}

#[tauri::command]
fn list_browsers(
    #[allow(unused_variables)] app: AppHandle,
    #[allow(unused_variables)] state: State<'_, AppState>,
) -> Result<Vec<BrowserInfo>, String> {
    #[cfg(target_os = "android")]
    {
        return android_bridge::list_android_browsers(&app);
    }
    #[cfg(not(target_os = "android"))]
    {
        Ok(state.service.list_browsers())
    }
}

#[tauri::command]
fn list_apps(state: State<'_, AppState>) -> Result<Vec<WebApp>, String> {
    state.service.list_apps().map_err(|e| e.to_string())
}

#[tauri::command]
async fn fetch_site_meta(
    state: State<'_, AppState>,
    url: String,
) -> Result<FetchedSiteMeta, String> {
    state
        .service
        .fetch_meta(&url)
        .await
        .map_err(|e| e.to_string())
}

#[tauri::command]
fn save_app(
    #[allow(unused_variables)] app_handle: AppHandle,
    state: State<'_, AppState>,
    request: SaveWebAppRequest,
) -> Result<WebApp, String> {
    let saved = state.service.save_app(request).map_err(|e| e.to_string())?;
    Ok(saved)
}

#[tauri::command]
fn delete_app(state: State<'_, AppState>, id: String) -> Result<bool, String> {
    state.service.delete_app(&id).map_err(|e| e.to_string())
}

#[tauri::command]
fn launch_app(
    #[allow(unused_variables)] app_handle: AppHandle,
    state: State<'_, AppState>,
    id: String,
) -> Result<(), String> {
    #[cfg(target_os = "android")]
    {
        let apps = state.service.list_apps().map_err(|e| e.to_string())?;
        let target = apps
            .into_iter()
            .find(|a| a.id == id)
            .ok_or_else(|| format!("Kayıt bulunamadı: {id}"))?;
        return android_bridge::launch_in_android_browser(
            &app_handle,
            &target.url,
            &target.browser_executable,
        );
    }
    #[cfg(not(target_os = "android"))]
    {
        state
            .service
            .launch_app(&id)
            .map(|_| ())
            .map_err(|e| e.to_string())
    }
}

#[tauri::command]
fn pin_android_shortcut(
    #[allow(unused_variables)] app_handle: AppHandle,
    state: State<'_, AppState>,
    id: String,
) -> Result<bool, String> {
    #[cfg(target_os = "android")]
    {
        let apps = state.service.list_apps().map_err(|e| e.to_string())?;
        let target = apps
            .into_iter()
            .find(|a| a.id == id)
            .ok_or_else(|| format!("Kayıt bulunamadı: {id}"))?;
        return android_bridge::pin_shortcut(&app_handle, &target);
    }
    #[cfg(not(target_os = "android"))]
    {
        let _ = (state, id);
        Err("Ana ekrana sabitleme yalnızca Android'de desteklenir.".into())
    }
}

#[tauri::command]
fn open_external_url(
    #[allow(unused_variables)] app_handle: AppHandle,
    url: String,
) -> Result<(), String> {
    if !url.starts_with("https://") && !url.starts_with("http://") {
        return Err("Yalnızca http:// veya https:// adresleri açılabilir.".into());
    }

    #[cfg(target_os = "android")]
    {
        return android_bridge::launch_in_android_browser(&app_handle, &url, "");
    }

    #[cfg(target_os = "windows")]
    {
        use std::os::windows::process::CommandExt;
        const CREATE_NO_WINDOW: u32 = 0x08000000;
        std::process::Command::new("cmd")
            .args(["/C", "start", "", &url])
            .creation_flags(CREATE_NO_WINDOW)
            .spawn()
            .map_err(|e| format!("Bağlantı açılamadı: {e}"))?;
        return Ok(());
    }

    #[cfg(not(any(target_os = "android", target_os = "windows")))]
    {
        let opener = if cfg!(target_os = "macos") { "open" } else { "xdg-open" };
        std::process::Command::new(opener)
            .arg(&url)
            .spawn()
            .map_err(|e| format!("Bağlantı açılamadı: {e}"))?;
        Ok(())
    }
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    let builder = tauri::Builder::default();

    #[cfg(target_os = "android")]
    let builder = builder.plugin(android_bridge::init_plugin());

    builder
        .setup(|app| {
            let data_dir = app
                .path()
                .app_data_dir()
                .map_err(|e| format!("Veri klasörü alınamadı: {e}"))?;
            let store = AppStore::new(data_dir).map_err(|e| e.to_string())?;
            let service = Arc::new(SiteDockService::new(store));
            app.manage(AppState { service });
            Ok(())
        })
        .invoke_handler(tauri::generate_handler![
            get_platform_info,
            list_browsers,
            list_apps,
            fetch_site_meta,
            save_app,
            delete_app,
            launch_app,
            pin_android_shortcut,
            open_external_url,
        ])
        .run(tauri::generate_context!())
        .expect("SiteDock başlatılamadı");
}
