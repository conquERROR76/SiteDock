use std::collections::HashSet;
use std::os::windows::process::CommandExt;
use std::path::{Path, PathBuf};
use std::process::Command;

use base64::engine::general_purpose::STANDARD as BASE64;
use base64::Engine;
use winreg::enums::{HKEY_CURRENT_USER, HKEY_LOCAL_MACHINE};
use winreg::RegKey;

use crate::error::{CoreError, Result};
use crate::models::{BrowserEngine, BrowserInfo, BrowserProfile, PlatformInfo, WebApp};
use crate::platform::{build_launch_args, ensure_profile_dir, sanitize_filename};

const CREATE_NO_WINDOW: u32 = 0x0800_0000;

pub fn platform_info() -> PlatformInfo {
    PlatformInfo {
        os: "windows".to_string(),
        is_mobile: false,
        supports_desktop_shortcuts: true,
        supports_start_menu_shortcuts: true,
        supports_isolated_profiles: true,
        supports_home_screen_pin: false,
    }
}

struct KnownBrowser {
    id: &'static str,
    name: &'static str,
    engine: BrowserEngine,
    rel_paths: &'static [&'static str],
}

const KNOWN_BROWSERS: &[KnownBrowser] = &[
    KnownBrowser {
        id: "chrome",
        name: "Google Chrome",
        engine: BrowserEngine::Chromium,
        rel_paths: &["Google\\Chrome\\Application\\chrome.exe"],
    },
    KnownBrowser {
        id: "edge",
        name: "Microsoft Edge",
        engine: BrowserEngine::Chromium,
        rel_paths: &["Microsoft\\Edge\\Application\\msedge.exe"],
    },
    KnownBrowser {
        id: "brave",
        name: "Brave",
        engine: BrowserEngine::Chromium,
        rel_paths: &["BraveSoftware\\Brave-Browser\\Application\\brave.exe"],
    },
    KnownBrowser {
        id: "vivaldi",
        name: "Vivaldi",
        engine: BrowserEngine::Chromium,
        rel_paths: &["Vivaldi\\Application\\vivaldi.exe"],
    },
    KnownBrowser {
        id: "opera",
        name: "Opera",
        engine: BrowserEngine::Chromium,
        rel_paths: &["Programs\\Opera\\opera.exe", "Opera\\opera.exe"],
    },
    KnownBrowser {
        id: "opera-gx",
        name: "Opera GX",
        engine: BrowserEngine::Chromium,
        rel_paths: &["Programs\\Opera GX\\opera.exe", "Opera GX\\opera.exe"],
    },
    KnownBrowser {
        id: "firefox",
        name: "Mozilla Firefox",
        engine: BrowserEngine::Firefox,
        rel_paths: &["Mozilla Firefox\\firefox.exe"],
    },
    KnownBrowser {
        id: "zen",
        name: "Zen Browser",
        engine: BrowserEngine::Firefox,
        rel_paths: &["Zen Browser\\zen.exe"],
    },
    KnownBrowser {
        id: "librewolf",
        name: "LibreWolf",
        engine: BrowserEngine::Firefox,
        rel_paths: &["LibreWolf\\librewolf.exe"],
    },
    KnownBrowser {
        id: "chromium",
        name: "Chromium",
        engine: BrowserEngine::Chromium,
        rel_paths: &["Chromium\\Application\\chrome.exe"],
    },
];

pub fn detect_browsers() -> Vec<BrowserInfo> {
    let mut found: Vec<BrowserInfo> = Vec::new();
    let mut seen_paths: HashSet<String> = HashSet::new();

    let roots: Vec<PathBuf> = [
        std::env::var_os("PROGRAMFILES"),
        std::env::var_os("PROGRAMFILES(X86)"),
        std::env::var_os("LOCALAPPDATA"),
    ]
    .into_iter()
    .flatten()
    .map(PathBuf::from)
    .collect();

    for kb in KNOWN_BROWSERS {
        for root in &roots {
            for rel in kb.rel_paths {
                let candidate = root.join(rel);
                if candidate.is_file() {
                    let key = candidate.to_string_lossy().to_ascii_lowercase();
                    if seen_paths.insert(key) {
                        let supports_app = matches!(kb.engine, BrowserEngine::Chromium);
                        let supports_iso =
                            matches!(kb.engine, BrowserEngine::Chromium | BrowserEngine::Firefox);
                        found.push(BrowserInfo {
                            id: kb.id.to_string(),
                            name: kb.name.to_string(),
                            executable: candidate.to_string_lossy().to_string(),
                            engine: kb.engine.clone(),
                            supports_app_mode: supports_app,
                            supports_isolated_profile: supports_iso,
                            is_custom: false,
                        });
                    }
                }
            }
        }
    }

    // Also scan Windows Registry StartMenuInternet for any additional browsers
    for root_hive in [HKEY_LOCAL_MACHINE, HKEY_CURRENT_USER] {
        let hkey = RegKey::predef(root_hive);
        if let Ok(smi) = hkey.open_subkey("SOFTWARE\\Clients\\StartMenuInternet") {
            for sub_name in smi.enum_keys().flatten() {
                if let Ok(browser_key) = smi.open_subkey(&sub_name) {
                    let display_name: String = browser_key
                        .get_value("")
                        .unwrap_or_else(|_| sub_name.clone());
                    if let Ok(cmd_key) = browser_key.open_subkey("shell\\open\\command") {
                        if let Ok(raw_cmd) = cmd_key.get_value::<String, _>("") {
                            let exe_path = extract_exe_path(&raw_cmd);
                            if !exe_path.is_empty() && Path::new(&exe_path).is_file() {
                                let lower = exe_path.to_ascii_lowercase();
                                if lower.contains("iexplore.exe") {
                                    continue;
                                }
                                if seen_paths.insert(lower.clone()) {
                                    let engine = infer_engine(&lower, &display_name);
                                    let supports_app = matches!(engine, BrowserEngine::Chromium);
                                    let supports_iso = matches!(
                                        engine,
                                        BrowserEngine::Chromium | BrowserEngine::Firefox
                                    );
                                    found.push(BrowserInfo {
                                        id: sub_name.to_ascii_lowercase().replace(' ', "-"),
                                        name: display_name,
                                        executable: exe_path,
                                        engine,
                                        supports_app_mode: supports_app,
                                        supports_isolated_profile: supports_iso,
                                        is_custom: false,
                                    });
                                }
                            }
                        }
                    }
                }
            }
        }
    }

    found
}

fn extract_exe_path(raw: &str) -> String {
    let trimmed = raw.trim();
    if let Some(rest) = trimmed.strip_prefix('"') {
        rest.split('"').next().unwrap_or("").trim().to_string()
    } else {
        trimmed.split_whitespace().next().unwrap_or("").to_string()
    }
}

fn infer_engine(lower_exe: &str, display_name: &str) -> BrowserEngine {
    let hay = format!("{lower_exe} {}", display_name.to_ascii_lowercase());
    if hay.contains("firefox")
        || hay.contains("zen")
        || hay.contains("librewolf")
        || hay.contains("waterfox")
        || hay.contains("floorp")
    {
        BrowserEngine::Firefox
    } else if hay.contains("chrome")
        || hay.contains("msedge")
        || hay.contains("edge")
        || hay.contains("brave")
        || hay.contains("opera")
        || hay.contains("vivaldi")
        || hay.contains("chromium")
        || hay.contains("yandex")
        || hay.contains("arc")
    {
        BrowserEngine::Chromium
    } else {
        BrowserEngine::Other
    }
}

fn escape_ps_single(s: &str) -> String {
    s.replace('\'', "''")
}

fn format_windows_args(args: &[String]) -> String {
    args.iter()
        .map(|arg| {
            if arg.contains(' ') || arg.contains('"') {
                format!("\"{}\"", arg.replace('"', "\\\""))
            } else {
                arg.clone()
            }
        })
        .collect::<Vec<_>>()
        .join(" ")
}

fn run_encoded_powershell(script: &str) -> Result<()> {
    let utf16: Vec<u8> = script
        .encode_utf16()
        .flat_map(|u| u.to_le_bytes())
        .collect();
    let encoded = BASE64.encode(utf16);

    let output = Command::new("powershell.exe")
        .args([
            "-NoProfile",
            "-NonInteractive",
            "-WindowStyle",
            "Hidden",
            "-EncodedCommand",
            &encoded,
        ])
        .creation_flags(CREATE_NO_WINDOW)
        .output()?;

    if !output.status.success() {
        let stderr = String::from_utf8_lossy(&output.stderr);
        return Err(CoreError::Platform(format!(
            "Kısayol oluşturulamadı: {stderr}"
        )));
    }
    Ok(())
}

fn get_desktop_dir() -> Option<PathBuf> {
    let userprofile = std::env::var_os("USERPROFILE")?;
    let desktop = PathBuf::from(userprofile).join("Desktop");
    if desktop.is_dir() {
        return Some(desktop);
    }
    None
}

fn get_start_menu_dir() -> Option<PathBuf> {
    let appdata = std::env::var_os("APPDATA")?;
    let dir = PathBuf::from(appdata)
        .join("Microsoft")
        .join("Windows")
        .join("Start Menu")
        .join("Programs")
        .join("SiteDock");
    let _ = std::fs::create_dir_all(&dir);
    Some(dir)
}

fn write_lnk_file(
    lnk_path: &Path,
    target_exe: &str,
    arguments: &str,
    icon_path: Option<&str>,
    description: &str,
) -> Result<()> {
    let working_dir = Path::new(target_exe)
        .parent()
        .map(|p| p.to_string_lossy().to_string())
        .unwrap_or_default();

    let mut script = format!(
        "$ws = New-Object -ComObject WScript.Shell\n\
         $sc = $ws.CreateShortcut('{lnk}')\n\
         $sc.TargetPath = '{target}'\n\
         $sc.Arguments = '{args}'\n\
         $sc.WorkingDirectory = '{wd}'\n\
         $sc.Description = '{desc}'\n",
        lnk = escape_ps_single(&lnk_path.to_string_lossy()),
        target = escape_ps_single(target_exe),
        args = escape_ps_single(arguments),
        wd = escape_ps_single(&working_dir),
        desc = escape_ps_single(description),
    );

    if let Some(ico) = icon_path {
        if Path::new(ico).is_file() {
            script.push_str(&format!(
                "$sc.IconLocation = '{},0'\n",
                escape_ps_single(ico)
            ));
        }
    }

    script.push_str("$sc.Save()\n");
    run_encoded_powershell(&script)
}

pub fn create_shortcuts(app: &WebApp) -> Result<(Option<String>, Option<String>)> {
    ensure_profile_dir(app)?;

    let args_str = format_windows_args(&build_launch_args(app));
    let safe_name = sanitize_filename(&app.name);
    let icon = app.icon_ico_path.as_deref();
    let desc = format!("{} (SiteDock)", app.name);

    let mut desktop_path = None;
    if app.create_desktop_shortcut {
        if let Some(dir) = get_desktop_dir() {
            let lnk = dir.join(format!("{safe_name}.lnk"));
            write_lnk_file(&lnk, &app.browser_executable, &args_str, icon, &desc)?;
            desktop_path = Some(lnk.to_string_lossy().to_string());
        }
    }

    let mut start_menu_path = None;
    if app.create_start_menu_shortcut {
        if let Some(dir) = get_start_menu_dir() {
            let lnk = dir.join(format!("{safe_name}.lnk"));
            write_lnk_file(&lnk, &app.browser_executable, &args_str, icon, &desc)?;
            start_menu_path = Some(lnk.to_string_lossy().to_string());
        }
    }

    Ok((desktop_path, start_menu_path))
}

pub fn remove_shortcuts(app: &WebApp) {
    if let Some(p) = &app.desktop_shortcut_path {
        let _ = std::fs::remove_file(p);
    }
    if let Some(p) = &app.start_menu_shortcut_path {
        let _ = std::fs::remove_file(p);
    }
}

pub fn launch_app(app: &WebApp) -> Result<()> {
    ensure_profile_dir(app)?;
    let args = build_launch_args(app);
    Command::new(&app.browser_executable)
        .args(&args)
        .spawn()
        .map_err(|e| CoreError::Platform(format!("Tarayıcı başlatılamadı: {e}")))?;
    Ok(())
}

pub fn list_browser_profiles(executable: &str, engine: &BrowserEngine) -> Vec<BrowserProfile> {
    match engine {
        BrowserEngine::Chromium => list_chromium_profiles(executable),
        BrowserEngine::Firefox => list_firefox_profiles(executable),
        BrowserEngine::Other => Vec::new(),
    }
}

fn chromium_user_data_dir(executable: &str) -> Option<PathBuf> {
    let local = PathBuf::from(std::env::var_os("LOCALAPPDATA")?);
    let lower = executable.to_ascii_lowercase();
    let rel = if lower.contains("msedge") || lower.contains("microsoft\\edge") {
        "Microsoft\\Edge\\User Data"
    } else if lower.contains("brave") {
        "BraveSoftware\\Brave-Browser\\User Data"
    } else if lower.contains("vivaldi") {
        "Vivaldi\\User Data"
    } else if lower.contains("opera gx") {
        // Opera uses Roaming APPDATA
        let roaming = PathBuf::from(std::env::var_os("APPDATA")?);
        return Some(roaming.join("Opera Software\\Opera GX Stable"));
    } else if lower.contains("opera") {
        let roaming = PathBuf::from(std::env::var_os("APPDATA")?);
        return Some(roaming.join("Opera Software\\Opera Stable"));
    } else if lower.contains("chromium") {
        "Chromium\\User Data"
    } else if lower.contains("chrome") {
        "Google\\Chrome\\User Data"
    } else {
        return None;
    };
    Some(local.join(rel))
}

fn list_chromium_profiles(executable: &str) -> Vec<BrowserProfile> {
    let Some(user_data) = chromium_user_data_dir(executable) else {
        return Vec::new();
    };
    let local_state = user_data.join("Local State");
    let Ok(raw) = std::fs::read_to_string(&local_state) else {
        return Vec::new();
    };
    let Ok(val) = serde_json::from_str::<serde_json::Value>(&raw) else {
        return Vec::new();
    };
    let Some(cache) = val
        .get("profile")
        .and_then(|p| p.get("info_cache"))
        .and_then(|c| c.as_object())
    else {
        return Vec::new();
    };

    let mut profiles: Vec<BrowserProfile> = cache
        .iter()
        .map(|(dir, info)| {
            let name = info
                .get("name")
                .and_then(|n| n.as_str())
                .filter(|s| !s.trim().is_empty())
                .unwrap_or(dir)
                .to_string();
            BrowserProfile {
                id: dir.clone(),
                name,
                directory: dir.clone(),
            }
        })
        .collect();

    profiles.sort_by(|a, b| {
        if a.directory == "Default" {
            std::cmp::Ordering::Less
        } else if b.directory == "Default" {
            std::cmp::Ordering::Greater
        } else {
            a.name.to_lowercase().cmp(&b.name.to_lowercase())
        }
    });
    profiles
}

fn list_firefox_profiles(executable: &str) -> Vec<BrowserProfile> {
    let Some(appdata) = std::env::var_os("APPDATA") else {
        return Vec::new();
    };
    let roaming = PathBuf::from(appdata);
    let lower = executable.to_ascii_lowercase();
    let ini_path = if lower.contains("zen") {
        roaming.join("zen\\profiles.ini")
    } else if lower.contains("librewolf") {
        roaming.join("librewolf\\profiles.ini")
    } else {
        roaming.join("Mozilla\\Firefox\\profiles.ini")
    };

    let Ok(raw) = std::fs::read_to_string(&ini_path) else {
        return Vec::new();
    };

    let mut profiles = Vec::new();
    let mut in_profile = false;
    let mut current_name: Option<String> = None;

    for line in raw.lines() {
        let trimmed = line.trim();
        if trimmed.starts_with('[') && trimmed.ends_with(']') {
            if let Some(name) = current_name.take() {
                profiles.push(BrowserProfile {
                    id: name.clone(),
                    name: name.clone(),
                    directory: name,
                });
            }
            in_profile = trimmed.starts_with("[Profile");
        } else if in_profile {
            if let Some(rest) = trimmed.strip_prefix("Name=") {
                let n = rest.trim();
                if !n.is_empty() {
                    current_name = Some(n.to_string());
                }
            }
        }
    }
    if let Some(name) = current_name.take() {
        profiles.push(BrowserProfile {
            id: name.clone(),
            name: name.clone(),
            directory: name,
        });
    }
    profiles
}
