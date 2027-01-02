use sitedock_core::icon::{normalize_url, save_icon_assets};
use sitedock_core::platform::detect_browsers;
use sitedock_core::storage::AppStore;
use sitedock_core::SiteDockService;

#[test]
fn detects_installed_windows_browsers() {
    let browsers = detect_browsers();
    println!("Detected {} browsers:", browsers.len());
    for b in &browsers {
        println!("  - {} ({:?}) -> {}", b.name, b.engine, b.executable);
    }
    assert!(
        !browsers.is_empty(),
        "En az bir kurulu tarayıcı algılanmalı (ör. Edge/Chrome)"
    );
}

#[test]
fn normalizes_urls_and_generates_png_and_ico() {
    let u = normalize_url("youtube.com").expect("URL normalize edilmeli");
    assert_eq!(u.as_str(), "https://youtube.com/");

    // 1x1 blue PNG base64
    let sample_png = "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==";
    let tmp = std::env::temp_dir().join(format!("sitedock_test_{}", std::process::id()));
    let store = AppStore::new(tmp.clone()).expect("AppStore oluşturulmalı");
    let _service = SiteDockService::new(store.clone());

    let (png_path, ico_path, data_url) =
        save_icon_assets(&store.icons_dir(), "test-app", sample_png)
            .expect("PNG ve ICO üretilmeli");

    assert!(png_path.is_file(), "PNG dosyası oluşmalı");
    assert!(ico_path.is_file(), "ICO dosyası oluşmalı");
    assert!(data_url.starts_with("data:image/png;base64,"));

    // Clean up our own test temp dir
    let _ = std::fs::remove_dir_all(&tmp);
}

#[test]
fn v02_cli_args_export_import_and_reorder() {
    use sitedock_core::models::{BrowserEngine, SaveWebAppRequest};
    use sitedock_core::platform::build_launch_args;

    let tmp = std::env::temp_dir().join(format!("sitedock_v02_test_{}", std::process::id()));
    let _ = std::fs::remove_dir_all(&tmp);
    let store = AppStore::new(tmp.clone()).expect("AppStore oluşturulmalı");
    let service = SiteDockService::new(store);

    let a1 = service
        .save_app(SaveWebAppRequest {
            id: None,
            name: "ChatGPT".into(),
            url: "chatgpt.com".into(),
            browser_id: "edge".into(),
            browser_name: "Edge".into(),
            browser_executable: "msedge.exe".into(),
            browser_engine: BrowserEngine::Chromium,
            isolated_profile: false,
            create_desktop_shortcut: false,
            create_start_menu_shortcut: false,
            icon_data_url: None,
            category: "AI".into(),
            favorite: true,
            browser_profile: Some("Profile 1".into()),
            extra_args: Some("--proxy-server=\"http://127.0.0.1:8080\"".into()),
            incognito: true,
            start_maximized: true,
            firefox_minimal_ui: false,
            icon_bg_color: Some("#FFDD00".into()),
            icon_rounded: true,
        })
        .expect("a1 kaydedilmeli");

    let args = build_launch_args(&a1);
    assert!(args.contains(&"--profile-directory=Profile 1".to_string()));
    assert!(args.contains(&"--incognito".to_string()));
    assert!(args.contains(&"--start-maximized".to_string()));
    assert!(args.contains(&"--proxy-server=http://127.0.0.1:8080".to_string()));
    assert!(args.contains(&"--app=https://chatgpt.com/".to_string()));

    let a2 = service
        .save_app(SaveWebAppRequest {
            id: None,
            name: "GitHub".into(),
            url: "github.com".into(),
            browser_id: "firefox".into(),
            browser_name: "Firefox".into(),
            browser_executable: "firefox.exe".into(),
            browser_engine: BrowserEngine::Firefox,
            isolated_profile: true,
            create_desktop_shortcut: false,
            create_start_menu_shortcut: false,
            icon_data_url: None,
            category: "Dev".into(),
            favorite: false,
            browser_profile: None,
            extra_args: None,
            incognito: false,
            start_maximized: false,
            firefox_minimal_ui: true,
            icon_bg_color: None,
            icon_rounded: true,
        })
        .expect("a2 kaydedilmeli");

    // Verify Firefox minimal UI files were created
    let prof_dir = std::path::PathBuf::from(a2.profile_dir.as_ref().unwrap());
    assert!(prof_dir.join("user.js").is_file());
    assert!(prof_dir.join("chrome").join("userChrome.css").is_file());

    // Reorder
    let reordered = service
        .reorder_apps(&[a1.id.clone(), a2.id.clone()])
        .expect("reorder çalışmalı");
    assert_eq!(reordered[0].id, a1.id);
    assert_eq!(reordered[1].id, a2.id);

    // Export & Import
    let bundle = service.export_bundle("0.2.0").expect("export çalışmalı");
    assert_eq!(bundle.apps.len(), 2);
    let res = service.import_bundle(bundle, &[]).expect("import çalışmalı");
    assert_eq!(res.updated_apps, 2);

    let _ = std::fs::remove_dir_all(&tmp);
}

#[test]
fn import_keeps_browser_known_to_the_platform() {
    use sitedock_core::models::{BrowserEngine, BrowserInfo, SaveWebAppRequest};

    let tmp = std::env::temp_dir().join(format!("sitedock_import_test_{}", std::process::id()));
    let service = SiteDockService::new(AppStore::new(tmp.clone()).expect("store"));
    service
        .save_app(SaveWebAppRequest {
            id: None,
            name: "Wikipedia".into(),
            url: "wikipedia.org".into(),
            browser_id: "org.mozilla.firefox".into(),
            browser_name: "Firefox".into(),
            browser_executable: "org.mozilla.firefox".into(),
            browser_engine: BrowserEngine::Firefox,
            isolated_profile: false,
            create_desktop_shortcut: false,
            create_start_menu_shortcut: false,
            icon_data_url: None,
            category: String::new(),
            favorite: false,
            browser_profile: None,
            extra_args: None,
            incognito: false,
            start_maximized: false,
            firefox_minimal_ui: false,
            icon_bg_color: None,
            icon_rounded: true,
        })
        .expect("save");
    let bundle = service.export_bundle("0.2.1").expect("export");
    let browser = |id: &str, name: &str, engine| BrowserInfo {
        id: id.into(),
        name: name.into(),
        executable: id.into(),
        engine,
        supports_app_mode: false,
        supports_isolated_profile: false,
        is_custom: false,
    };
    let chrome = browser("com.android.chrome", "Chrome", BrowserEngine::Chromium);
    let firefox = browser("org.mozilla.firefox", "Firefox", BrowserEngine::Firefox);

    service.import_bundle(bundle.clone(), &[chrome.clone(), firefox]).expect("import");
    assert_eq!(service.list_apps().unwrap()[0].browser_id, "org.mozilla.firefox");

    service.import_bundle(bundle, &[chrome]).expect("import");
    assert_eq!(service.list_apps().unwrap()[0].browser_id, "com.android.chrome");

    // Restoring on an empty device keeps the order of the backup
    let mut two = service.export_bundle("0.2.1").expect("export");
    let mut second = two.apps[0].clone();
    second.id = "second".into();
    two.apps.push(second);
    let ids: Vec<String> = two.apps.iter().map(|a| a.id.clone()).collect();
    let other = std::env::temp_dir().join(format!("sitedock_restore_test_{}", std::process::id()));
    let fresh = SiteDockService::new(AppStore::new(other.clone()).expect("store"));
    fresh.import_bundle(two, &[]).expect("import");
    let restored: Vec<String> = fresh.list_apps().unwrap().into_iter().map(|a| a.id).collect();
    assert_eq!(restored, ids);
    let _ = std::fs::remove_dir_all(&other);

    let _ = std::fs::remove_dir_all(&tmp);
}
