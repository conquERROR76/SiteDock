#[cfg(target_os = "windows")]
mod windows;
#[cfg(not(target_os = "windows"))]
mod fallback;

use crate::error::Result;
use crate::models::{BrowserInfo, PlatformInfo, WebApp};

#[cfg(target_os = "windows")]
pub use windows::{create_shortcuts, detect_browsers, launch_app, platform_info, remove_shortcuts};

#[cfg(not(target_os = "windows"))]
pub use fallback::{create_shortcuts, detect_browsers, launch_app, platform_info, remove_shortcuts};

pub fn sanitize_filename(name: &str) -> String {
    let invalid = ['<', '>', ':', '"', '/', '\\', '|', '?', '*'];
    let cleaned: String = name
        .trim()
        .chars()
        .map(|c| if invalid.contains(&c) || c.is_control() { '_' } else { c })
        .collect();
    let trimmed = cleaned.trim_matches(|c| c == '.' || c == ' ');
    if trimmed.is_empty() {
        "SiteDock App".to_string()
    } else {
        trimmed.chars().take(80).collect()
    }
}

pub fn build_launch_args(app: &WebApp) -> Vec<String> {
    use crate::models::BrowserEngine;

    let mut args = Vec::new();
    match app.browser_engine {
        BrowserEngine::Chromium => {
            if app.isolated_profile {
                if let Some(dir) = &app.profile_dir {
                    args.push(format!("--user-data-dir={dir}"));
                    args.push("--no-first-run".to_string());
                    args.push("--no-default-browser-check".to_string());
                }
            }
            args.push(format!("--app={}", app.url));
        }
        BrowserEngine::Firefox => {
            if app.isolated_profile {
                if let Some(dir) = &app.profile_dir {
                    args.push("--profile".to_string());
                    args.push(dir.clone());
                    args.push("--no-remote".to_string());
                }
            }
            args.push("--new-window".to_string());
            args.push(app.url.clone());
        }
        BrowserEngine::Other => {
            args.push(app.url.clone());
        }
    }
    args
}

pub fn ensure_profile_dir(app: &WebApp) -> Result<()> {
    if app.isolated_profile {
        if let Some(dir) = &app.profile_dir {
            std::fs::create_dir_all(dir)?;
        }
    }
    Ok(())
}

// Keep PlatformInfo and BrowserInfo referenced in module root
#[allow(dead_code)]
fn _type_check(_: PlatformInfo, _: BrowserInfo) {}
