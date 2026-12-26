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
