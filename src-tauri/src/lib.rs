#[cfg(target_os = "android")]
mod android_bridge;

use std::io::{Read, Write};
use std::net::{TcpListener, UdpSocket};
use std::sync::atomic::{AtomicBool, Ordering};
use std::sync::{Arc, Mutex};
use std::time::{Duration, Instant};

use qrcode::render::svg;
use qrcode::QrCode;
use serde::Serialize;
use sitedock_core::models::{
    BrowserEngine, BrowserInfo, BrowserProfile, CustomBrowser, ExportBundle, FetchedSiteMeta,
    ImportResult, PlatformInfo, ProfileStats, SaveWebAppRequest, UpdateInfo, WebApp,
};
use sitedock_core::storage::AppStore;
use sitedock_core::SiteDockService;
use tauri::{AppHandle, Manager, State};

struct AppState {
    service: Arc<SiteDockService>,
    lan_sync_stop: Mutex<Option<Arc<AtomicBool>>>,
}

#[derive(Debug, Serialize)]
#[serde(rename_all = "camelCase")]
struct LanSyncInfo {
    url: String,
    qr_svg: String,
    expires_in_secs: u64,
}

#[tauri::command]
fn get_app_version(app: AppHandle) -> String {
    app.package_info().version.to_string()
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
fn list_custom_browsers(state: State<'_, AppState>) -> Result<Vec<CustomBrowser>, String> {
    state
        .service
        .list_custom_browsers()
        .map_err(|e| e.to_string())
}

#[tauri::command]
fn add_custom_browser(
    state: State<'_, AppState>,
    name: String,
    executable: String,
    engine: BrowserEngine,
) -> Result<CustomBrowser, String> {
    state
        .service
        .add_custom_browser(name, executable, engine)
        .map_err(|e| e.to_string())
}

#[tauri::command]
fn remove_custom_browser(state: State<'_, AppState>, id: String) -> Result<bool, String> {
    state
        .service
        .remove_custom_browser(&id)
        .map_err(|e| e.to_string())
}

#[tauri::command]
fn pick_browser_exe() -> Result<Option<String>, String> {
    #[cfg(target_os = "windows")]
    {
        use std::os::windows::process::CommandExt;
        const CREATE_NO_WINDOW: u32 = 0x0800_0000;
        let script = r#"
Add-Type -AssemblyName System.Windows.Forms
$dlg = New-Object System.Windows.Forms.OpenFileDialog
$dlg.Filter = "Executable (*.exe)|*.exe|All Files (*.*)|*.*"
$dlg.Title = "SiteDock - Tarayıcı Seç / Select Browser"
if ($dlg.ShowDialog() -eq [System.Windows.Forms.DialogResult]::OK) {
    [Console]::OutputEncoding = [System.Text.Encoding]::UTF8
    Write-Output $dlg.FileName
}
"#;
        let out = std::process::Command::new("powershell.exe")
            .args(["-NoProfile", "-STA", "-Command", script])
            .creation_flags(CREATE_NO_WINDOW)
            .output()
            .map_err(|e| format!("Dosya seçici açılamadı: {e}"))?;
        let path = String::from_utf8_lossy(&out.stdout).trim().to_string();
        if path.is_empty() {
            Ok(None)
        } else {
            Ok(Some(path))
        }
    }
    #[cfg(not(target_os = "windows"))]
    {
        Ok(None)
    }
}

#[tauri::command]
fn list_browser_profiles(
    state: State<'_, AppState>,
    executable: String,
    engine: BrowserEngine,
) -> Vec<BrowserProfile> {
    state.service.list_browser_profiles(&executable, &engine)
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
    app_handle: AppHandle,
    state: State<'_, AppState>,
    request: SaveWebAppRequest,
) -> Result<WebApp, String> {
    let saved = state.service.save_app(request).map_err(|e| e.to_string())?;
    #[cfg(not(any(target_os = "android", target_os = "ios")))]
    let _ = refresh_tray_menu(&app_handle, &state.service);
    let _ = app_handle;
    Ok(saved)
}

#[tauri::command]
fn toggle_favorite(
    app_handle: AppHandle,
    state: State<'_, AppState>,
    id: String,
) -> Result<WebApp, String> {
    let updated = state
        .service
        .toggle_favorite(&id)
        .map_err(|e| e.to_string())?;
    #[cfg(not(any(target_os = "android", target_os = "ios")))]
    let _ = refresh_tray_menu(&app_handle, &state.service);
    let _ = app_handle;
    Ok(updated)
}

#[tauri::command]
fn reorder_apps(
    app_handle: AppHandle,
    state: State<'_, AppState>,
    ordered_ids: Vec<String>,
) -> Result<Vec<WebApp>, String> {
    let apps = state
        .service
        .reorder_apps(&ordered_ids)
        .map_err(|e| e.to_string())?;
    #[cfg(not(any(target_os = "android", target_os = "ios")))]
    let _ = refresh_tray_menu(&app_handle, &state.service);
    let _ = app_handle;
    Ok(apps)
}

#[tauri::command]
fn delete_app(
    app_handle: AppHandle,
    state: State<'_, AppState>,
    id: String,
    delete_profile: Option<bool>,
) -> Result<bool, String> {
    let res = state
        .service
        .delete_app(&id, delete_profile.unwrap_or(false))
        .map_err(|e| e.to_string())?;
    #[cfg(not(any(target_os = "android", target_os = "ios")))]
    let _ = refresh_tray_menu(&app_handle, &state.service);
    let _ = app_handle;
    Ok(res)
}

#[tauri::command]
fn get_profile_stats(state: State<'_, AppState>, id: String) -> Result<ProfileStats, String> {
    state
        .service
        .get_profile_stats(&id)
        .map_err(|e| e.to_string())
}

#[tauri::command]
fn clear_profile(state: State<'_, AppState>, id: String) -> Result<bool, String> {
    state
        .service
        .clear_profile(&id)
        .map_err(|e| e.to_string())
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
fn launch_workspace(
    #[allow(unused_variables)] app_handle: AppHandle,
    state: State<'_, AppState>,
    category: String,
) -> Result<usize, String> {
    #[cfg(target_os = "android")]
    {
        let _ = (app_handle, state, category);
        return Err("Toplu çalışma alanı başlatma yalnızca masaüstünde desteklenir.".into());
    }
    #[cfg(not(target_os = "android"))]
    {
        state
            .service
            .launch_workspace(&category)
            .map_err(|e| e.to_string())
    }
}

#[tauri::command]
fn export_data(app_handle: AppHandle, state: State<'_, AppState>) -> Result<String, String> {
    let version = app_handle.package_info().version.to_string();
    let bundle = state
        .service
        .export_bundle(&version)
        .map_err(|e| e.to_string())?;
    serde_json::to_string_pretty(&bundle).map_err(|e| e.to_string())
}

/// Android only: writes the backup through the system file picker. Returns false if cancelled.
#[tauri::command]
async fn save_export_file(
    #[allow(unused_variables)] app_handle: AppHandle,
    #[allow(unused_variables)] file_name: String,
    #[allow(unused_variables)] content: String,
) -> Result<bool, String> {
    #[cfg(target_os = "android")]
    {
        return android_bridge::save_text_file(&app_handle, &file_name, &content).await;
    }
    #[cfg(not(target_os = "android"))]
    {
        Err("Bu komut yalnızca Android'de desteklenir.".into())
    }
}

/// True only for the Google Play build. That build has no update check and no donation link.
#[tauri::command]
fn is_play_store_build(#[allow(unused_variables)] app_handle: AppHandle) -> bool {
    #[cfg(target_os = "android")]
    {
        return android_bridge::is_play_store(&app_handle).unwrap_or(false);
    }
    #[cfg(not(target_os = "android"))]
    {
        false
    }
}

#[tauri::command]
fn import_data(
    app_handle: AppHandle,
    state: State<'_, AppState>,
    json: String,
) -> Result<ImportResult, String> {
    let bundle: ExportBundle =
        serde_json::from_str(&json).map_err(|e| format!("Geçersiz yedek JSON formatı: {e}"))?;

    #[cfg(target_os = "android")]
    let platform_browsers = android_bridge::list_android_browsers(&app_handle).unwrap_or_default();
    #[cfg(not(target_os = "android"))]
    let platform_browsers: Vec<BrowserInfo> = Vec::new();

    let res = state
        .service
        .import_bundle(bundle, &platform_browsers)
        .map_err(|e| e.to_string())?;

    #[cfg(not(any(target_os = "android", target_os = "ios")))]
    let _ = refresh_tray_menu(&app_handle, &state.service);

    Ok(res)
}

#[tauri::command]
async fn import_from_url(
    app_handle: AppHandle,
    state: State<'_, AppState>,
    url: String,
) -> Result<ImportResult, String> {
    let trimmed = url.trim();
    if !trimmed.starts_with("http://") && !trimmed.starts_with("https://") {
        return Err("Geçerli bir http:// veya https:// adresi girin.".into());
    }
    let client = reqwest::Client::builder()
        .timeout(Duration::from_secs(12))
        .build()
        .map_err(|e| e.to_string())?;
    let resp = client
        .get(trimmed)
        .send()
        .await
        .map_err(|e| format!("Bağlantı kurulamadı: {e}"))?;
    if !resp.status().is_success() {
        return Err(format!("Sunucu hatası: HTTP {}", resp.status()));
    }
    let json = resp
        .text()
        .await
        .map_err(|e| format!("Veri okunamadı: {e}"))?;

    import_data(app_handle, state, json)
}

fn detect_lan_ip() -> String {
    if let Ok(sock) = UdpSocket::bind("0.0.0.0:0") {
        if sock.connect("8.8.8.8:80").is_ok() {
            if let Ok(addr) = sock.local_addr() {
                return addr.ip().to_string();
            }
        }
    }
    "127.0.0.1".to_string()
}

#[tauri::command]
fn start_lan_sync(app_handle: AppHandle, state: State<'_, AppState>) -> Result<LanSyncInfo, String> {
    let version = app_handle.package_info().version.to_string();
    let bundle = state
        .service
        .export_bundle(&version)
        .map_err(|e| e.to_string())?;
    let payload = serde_json::to_string(&bundle).map_err(|e| e.to_string())?;

    // Stop any previous sync server
    if let Ok(mut guard) = state.lan_sync_stop.lock() {
        if let Some(prev) = guard.take() {
            prev.store(true, Ordering::Relaxed);
        }
    }

    let listener = TcpListener::bind("0.0.0.0:0")
        .map_err(|e| format!("Yerel aktarım sunucusu başlatılamadı: {e}"))?;
    let port = listener
        .local_addr()
        .map_err(|e| e.to_string())?
        .port();
    let _ = listener.set_nonblocking(true);

    let stop_flag = Arc::new(AtomicBool::new(false));
    if let Ok(mut guard) = state.lan_sync_stop.lock() {
        *guard = Some(stop_flag.clone());
    }

    let expires_in_secs = 300u64;
    let body_bytes = Arc::new(payload.into_bytes());
    std::thread::spawn(move || {
        let deadline = Instant::now() + Duration::from_secs(expires_in_secs);
        while !stop_flag.load(Ordering::Relaxed) && Instant::now() < deadline {
            match listener.accept() {
                Ok((mut stream, _)) => {
                    let _ = stream.set_read_timeout(Some(Duration::from_secs(3)));
                    let mut req_buf = [0u8; 1024];
                    let _ = stream.read(&mut req_buf);
                    let header = format!(
                        "HTTP/1.1 200 OK\r\n\
                         Content-Type: application/json; charset=utf-8\r\n\
                         Access-Control-Allow-Origin: *\r\n\
                         Content-Length: {}\r\n\
                         Connection: close\r\n\r\n",
                        body_bytes.len()
                    );
                    let _ = stream.write_all(header.as_bytes());
                    let _ = stream.write_all(&body_bytes);
                    let _ = stream.flush();
                }
                Err(ref e) if e.kind() == std::io::ErrorKind::WouldBlock => {
                    std::thread::sleep(Duration::from_millis(120));
                }
                Err(_) => break,
            }
        }
    });

    let ip = detect_lan_ip();
    let url = format!("http://{ip}:{port}/sitedock-export.json");
    let code = QrCode::new(url.as_bytes()).map_err(|e| format!("QR üretilemedi: {e}"))?;
    let qr_svg = code
        .render::<svg::Color>()
        .min_dimensions(220, 220)
        .dark_color(svg::Color("#0D0D0F"))
        .light_color(svg::Color("#FFFFFF"))
        .build();

    Ok(LanSyncInfo {
        url,
        qr_svg,
        expires_in_secs,
    })
}

#[tauri::command]
async fn check_for_updates(
    app_handle: AppHandle,
    state: State<'_, AppState>,
) -> Result<UpdateInfo, String> {
    let current = app_handle.package_info().version.to_string();
    if is_play_store_build(app_handle.clone()) {
        return Err("Play sürümü Google Play üzerinden güncellenir.".into());
    }
    state
        .service
        .check_for_updates(&current)
        .await
        .map_err(|e| e.to_string())
}

#[tauri::command]
fn get_pending_shared_url(
    #[allow(unused_variables)] app_handle: AppHandle,
) -> Result<Option<String>, String> {
    #[cfg(target_os = "android")]
    {
        return android_bridge::take_shared_url(&app_handle);
    }
    #[cfg(not(target_os = "android"))]
    {
        Ok(None)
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
        let opener = if cfg!(target_os = "macos") {
            "open"
        } else {
            "xdg-open"
        };
        std::process::Command::new(opener)
            .arg(&url)
            .spawn()
            .map_err(|e| format!("Bağlantı açılamadı: {e}"))?;
        Ok(())
    }
}

#[cfg(not(any(target_os = "android", target_os = "ios")))]
const TRAY_ID: &str = "sitedock-tray";

#[cfg(not(any(target_os = "android", target_os = "ios")))]
fn build_tray_menu(
    app: &AppHandle,
    service: &SiteDockService,
) -> tauri::Result<tauri::menu::Menu<tauri::Wry>> {
    use tauri::menu::{MenuBuilder, MenuItemBuilder};

    let mut builder = MenuBuilder::new(app);
    let show_item = MenuItemBuilder::with_id("tray_show", "SiteDock").build(app)?;
    builder = builder.item(&show_item).separator();

    if let Ok(apps) = service.list_apps() {
        for web_app in apps.iter().take(12) {
            let label = format!("{} ({})", web_app.name, web_app.browser_name);
            let item = MenuItemBuilder::with_id(format!("launch:{}", web_app.id), label)
                .build(app)?;
            builder = builder.item(&item);
        }
        if !apps.is_empty() {
            builder = builder.separator();
        }
    }

    let quit_item = MenuItemBuilder::with_id("tray_quit", "Çıkış / Quit").build(app)?;
    builder = builder.item(&quit_item);
    builder.build()
}

#[cfg(not(any(target_os = "android", target_os = "ios")))]
fn refresh_tray_menu(app: &AppHandle, service: &SiteDockService) -> tauri::Result<()> {
    if let Some(tray) = app.tray_by_id(TRAY_ID) {
        let menu = build_tray_menu(app, service)?;
        tray.set_menu(Some(menu))?;
    }
    Ok(())
}

#[cfg(not(any(target_os = "android", target_os = "ios")))]
fn setup_tray(app: &tauri::App, service: Arc<SiteDockService>) -> tauri::Result<()> {
    use tauri::tray::{MouseButton, MouseButtonState, TrayIconBuilder, TrayIconEvent};

    let menu = build_tray_menu(app.handle(), &service)?;
    let mut tray_builder = TrayIconBuilder::with_id(TRAY_ID)
        .menu(&menu)
        .tooltip("SiteDock — WebApp Manager")
        .show_menu_on_left_click(false)
        .on_menu_event(move |app_handle, event| {
            let id = event.id().as_ref();
            if id == "tray_show" {
                if let Some(win) = app_handle.get_webview_window("main") {
                    let _ = win.show();
                    let _ = win.unminimize();
                    let _ = win.set_focus();
                }
            } else if id == "tray_quit" {
                app_handle.exit(0);
            } else if let Some(app_id) = id.strip_prefix("launch:") {
                let _ = service.launch_app(app_id);
            }
        })
        .on_tray_icon_event(|tray, event| {
            if let TrayIconEvent::Click {
                button: MouseButton::Left,
                button_state: MouseButtonState::Up,
                ..
            } = event
            {
                let app_handle = tray.app_handle();
                if let Some(win) = app_handle.get_webview_window("main") {
                    let _ = win.show();
                    let _ = win.unminimize();
                    let _ = win.set_focus();
                }
            }
        });

    if let Some(icon) = app.default_window_icon() {
        tray_builder = tray_builder.icon(icon.clone());
    }

    tray_builder.build(app)?;
    Ok(())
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

            #[cfg(not(any(target_os = "android", target_os = "ios")))]
            let _ = setup_tray(app, service.clone());

            app.manage(AppState {
                service,
                lan_sync_stop: Mutex::new(None),
            });
            Ok(())
        })
        .invoke_handler(tauri::generate_handler![
            get_app_version,
            get_platform_info,
            list_browsers,
            list_custom_browsers,
            add_custom_browser,
            remove_custom_browser,
            pick_browser_exe,
            list_browser_profiles,
            list_apps,
            fetch_site_meta,
            save_app,
            toggle_favorite,
            reorder_apps,
            delete_app,
            get_profile_stats,
            clear_profile,
            launch_app,
            launch_workspace,
            export_data,
            save_export_file,
            is_play_store_build,
            import_data,
            import_from_url,
            start_lan_sync,
            check_for_updates,
            get_pending_shared_url,
            pin_android_shortcut,
            open_external_url,
        ])
        .run(tauri::generate_context!())
        .expect("SiteDock başlatılamadı");
}
