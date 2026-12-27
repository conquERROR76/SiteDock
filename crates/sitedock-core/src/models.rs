use chrono::{DateTime, Utc};
use serde::{Deserialize, Serialize};

fn default_true() -> bool {
    true
}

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
    #[serde(default)]
    pub is_custom: bool,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct CustomBrowser {
    pub id: String,
    pub name: String,
    pub executable: String,
    pub engine: BrowserEngine,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct BrowserProfile {
    pub id: String,
    pub name: String,
    pub directory: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct IconCandidatePreview {
    pub data_url: String,
    pub source_url: String,
    pub width: u32,
    pub height: u32,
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

    // --- v0.2.0 fields (all backwards-compatible with serde default) ---
    #[serde(default)]
    pub category: String,
    #[serde(default)]
    pub favorite: bool,
    #[serde(default)]
    pub sort_order: i32,
    /// Existing browser profile directory (e.g. "Default", "Profile 1") when not using isolated_profile
    #[serde(default)]
    pub browser_profile: Option<String>,
    /// Extra CLI arguments passed to the browser
    #[serde(default)]
    pub extra_args: Option<String>,
    #[serde(default)]
    pub incognito: bool,
    #[serde(default)]
    pub start_maximized: bool,
    /// For Firefox-based browsers with isolated profile: inject userChrome.css to hide browser chrome
    #[serde(default)]
    pub firefox_minimal_ui: bool,
    /// Optional hex background color applied behind transparent icons (e.g. "#FFFFFF")
    #[serde(default)]
    pub icon_bg_color: Option<String>,
    #[serde(default = "default_true")]
    pub icon_rounded: bool,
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
    #[serde(default)]
    pub icon_candidates: Vec<IconCandidatePreview>,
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

    // --- v0.2.0 optional fields ---
    #[serde(default)]
    pub category: String,
    #[serde(default)]
    pub favorite: bool,
    #[serde(default)]
    pub browser_profile: Option<String>,
    #[serde(default)]
    pub extra_args: Option<String>,
    #[serde(default)]
    pub incognito: bool,
    #[serde(default)]
    pub start_maximized: bool,
    #[serde(default)]
    pub firefox_minimal_ui: bool,
    #[serde(default)]
    pub icon_bg_color: Option<String>,
    #[serde(default = "default_true")]
    pub icon_rounded: bool,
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

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct ProfileStats {
    pub exists: bool,
    pub size_bytes: u64,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct ExportBundle {
    pub version: String,
    pub exported_at: DateTime<Utc>,
    pub apps: Vec<WebApp>,
    #[serde(default)]
    pub custom_browsers: Vec<CustomBrowser>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct ImportResult {
    pub imported_apps: usize,
    pub updated_apps: usize,
    pub imported_browsers: usize,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct UpdateInfo {
    pub current_version: String,
    pub latest_version: String,
    pub has_update: bool,
    pub release_url: String,
    pub release_notes: Option<String>,
}
