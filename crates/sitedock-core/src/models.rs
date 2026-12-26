use chrono::{DateTime, Utc};
use serde::{Deserialize, Serialize};

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq, Eq)]
#[serde(rename_all = "camelCase")]
pub enum BrowserEngine {
    Chromium,
    Firefox,
    Other,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct BrowserInfo {
    /// Stable identifier (e.g. "chrome", "edge", or Android package name like "com.android.chrome")
    pub id: String,
    pub name: String,
    /// Executable path on PC, or package name on Android
    pub executable: String,
    pub engine: BrowserEngine,
    pub supports_app_mode: bool,
    pub supports_isolated_profile: bool,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct WebApp {
    pub id: String,
    pub name: String,
    pub url: String,
    pub browser_id: String,
    pub browser_name: String,
    pub browser_executable: String,
    pub browser_engine: BrowserEngine,
    pub isolated_profile: bool,
    pub create_desktop_shortcut: bool,
    pub create_start_menu_shortcut: bool,
    /// Saved PNG icon path (used for UI and Android shortcuts)
    pub icon_png_path: Option<String>,
    /// Saved Windows .ico icon path
    pub icon_ico_path: Option<String>,
    /// Optional base64 data URI for instant rendering in UI
    pub icon_data_url: Option<String>,
    pub desktop_shortcut_path: Option<String>,
    pub start_menu_shortcut_path: Option<String>,
    pub profile_dir: Option<String>,
    pub created_at: DateTime<Utc>,
    pub updated_at: DateTime<Utc>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct FetchedSiteMeta {
    pub normalized_url: String,
    pub suggested_name: String,
    pub icon_data_url: Option<String>,
    pub icon_source_url: Option<String>,
    pub icon_width: Option<u32>,
    pub icon_height: Option<u32>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct SaveWebAppRequest {
    /// If present, updates an existing WebApp; otherwise creates a new one.
    pub id: Option<String>,
    pub name: String,
    pub url: String,
    pub browser_id: String,
    pub browser_name: String,
    pub browser_executable: String,
    pub browser_engine: BrowserEngine,
    pub isolated_profile: bool,
    pub create_desktop_shortcut: bool,
    pub create_start_menu_shortcut: bool,
    /// Base64 data URL (e.g. "data:image/png;base64,...") from auto-fetch or custom upload
    pub icon_data_url: Option<String>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct PlatformInfo {
    pub os: String,
    pub is_mobile: bool,
    pub supports_desktop_shortcuts: bool,
    pub supports_start_menu_shortcuts: bool,
    pub supports_isolated_profiles: bool,
    pub supports_home_screen_pin: bool,
}
