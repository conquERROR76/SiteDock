use crate::error::{CoreError, Result};
use crate::models::{BrowserEngine, BrowserInfo, BrowserProfile, PlatformInfo, WebApp};

pub fn platform_info() -> PlatformInfo {
    let os = std::env::consts::OS.to_string();
    let is_android = os == "android";
    PlatformInfo {
        os,
        is_mobile: is_android,
        supports_desktop_shortcuts: false,
        supports_start_menu_shortcuts: false,
        supports_isolated_profiles: false,
        supports_home_screen_pin: is_android,
    }
}

pub fn detect_browsers() -> Vec<BrowserInfo> {
    Vec::new()
}

pub fn list_browser_profiles(_executable: &str, _engine: &BrowserEngine) -> Vec<BrowserProfile> {
    Vec::new()
}

pub fn create_shortcuts(_app: &WebApp) -> Result<(Option<String>, Option<String>)> {
    Ok((None, None))
}

pub fn remove_shortcuts(_app: &WebApp) {}

pub fn launch_app(_app: &WebApp) -> Result<()> {
    Err(CoreError::Platform(
        "Bu platformda başlatma yerel köprü (Android/Desktop) üzerinden yapılır.".into(),
    ))
}
